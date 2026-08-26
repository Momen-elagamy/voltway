"""Admin operations center + financial reconciliation.

Every number here is computed from the live database -- no placeholders.
"""
from datetime import timedelta

from django.db.models import Avg, Count, Q, Sum
from django.db.models.functions import TruncDay
from django.utils import timezone

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import OwnerApplication
from apps.accounts.permissions import IsAdmin
from apps.bookings.models import Booking, BookingStatus
from apps.charging.models import ChargingSession, SessionStatus
from apps.disputes.models import Dispute, DisputeStatus
from apps.maintenance.models import MaintenanceTicket, TicketPriority, TicketStatus
from apps.notifications.models import Notification
from apps.payments.models import Payment, PaymentStatus
from apps.payouts.models import Payout, PayoutStatus
from apps.stations.models import Connector, ConnectorStatus, Station, StationStatus


class AdminOperationsView(APIView):
    """Single source of truth for the admin Operations Center."""

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        now = timezone.now()
        day_ago = now - timedelta(hours=24)

        charger_counts = dict(
            Connector.objects.values_list("status")
            .annotate(c=Count("id"))
            .values_list("status", "c")
        )
        station_counts = dict(
            Station.objects.values_list("status")
            .annotate(c=Count("id"))
            .values_list("status", "c")
        )
        active_sessions = ChargingSession.objects.filter(
            status=SessionStatus.IN_PROGRESS
        ).count()
        failed_sessions_24h = ChargingSession.objects.filter(
            status=SessionStatus.FAILED, end_time__gte=day_ago
        ).count()
        completed_sessions_24h = ChargingSession.objects.filter(
            status=SessionStatus.COMPLETED, end_time__gte=day_ago
        ).count()

        # Booking conflicts: overlapping confirmed/active bookings on the same
        # connector (data integrity signal, not a business metric).
        conflict_rows = (
            Booking.objects.filter(
                connector_id__in=Booking.objects.filter(
                    status__in=[BookingStatus.CONFIRMED, BookingStatus.ACTIVE]
                )
                .values("connector_id")
                .annotate(n=Count("id"))
                .filter(n__gt=1)
                .values("connector_id")
            )
            .filter(status__in=[BookingStatus.CONFIRMED, BookingStatus.ACTIVE])
            .values("connector_id")
            .distinct()
            .count()
        )

        payment_failures_24h = Payment.objects.filter(
            status=PaymentStatus.FAILED, updated_at__gte=day_ago
        ).aggregate(count=Count("id"), volume=Sum("amount"))

        open_tickets_by_priority = dict(
            MaintenanceTicket.objects.exclude(
                status__in=[TicketStatus.RESOLVED, TicketStatus.CANCELLED]
            )
            .values_list("priority")
            .annotate(c=Count("id"))
            .values_list("priority", "c")
        )
        open_disputes = Dispute.objects.exclude(
            status__in=[DisputeStatus.RESOLVED, DisputeStatus.REJECTED, DisputeStatus.CLOSED]
        ).count()
        pending_applications = OwnerApplication.objects.filter(status="pending").count()
        pending_stations = station_counts.get(StationStatus.PENDING_REVIEW, 0)

        total_connectors = sum(charger_counts.values()) or 1
        online = (
            charger_counts.get(ConnectorStatus.AVAILABLE, 0)
            + charger_counts.get(ConnectorStatus.OCCUPIED, 0)
        )
        offline = charger_counts.get(ConnectorStatus.OFFLINE, 0)
        faulted = charger_counts.get(ConnectorStatus.MAINTENANCE, 0)
        network_health = round((online / total_connectors) * 100)

        alerts = self._critical_alerts(now)

        return Response(
            {
                "generated_at": now,
                "network_health": network_health,
                "chargers": {
                    "total": total_connectors,
                    "online": online,
                    "available": charger_counts.get(ConnectorStatus.AVAILABLE, 0),
                    "charging": charger_counts.get(ConnectorStatus.OCCUPIED, 0),
                    "offline": offline,
                    "faulted": faulted,
                },
                "stations": {
                    "total": sum(station_counts.values()),
                    "active": station_counts.get(StationStatus.ACTIVE, 0),
                    "inactive": station_counts.get(StationStatus.INACTIVE, 0),
                    "maintenance": station_counts.get(StationStatus.MAINTENANCE, 0),
                    "pending_review": pending_stations,
                },
                "sessions": {
                    "active": active_sessions,
                    "completed_24h": completed_sessions_24h,
                    "failed_24h": failed_sessions_24h,
                },
                "bookings": {
                    "active": Booking.objects.filter(
                        status__in=[BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE]
                    ).count(),
                    "conflicting_connectors": conflict_rows,
                },
                "payments": {
                    "failures_24h": payment_failures_24h["count"] or 0,
                    "failure_volume_24h": str(payment_failures_24h["volume"] or "0.00"),
                },
                "maintenance": {
                    "open_total": sum(open_tickets_by_priority.values()),
                    "by_priority": {
                        "low": open_tickets_by_priority.get(TicketPriority.LOW, 0),
                        "medium": open_tickets_by_priority.get(TicketPriority.MEDIUM, 0),
                        "high": open_tickets_by_priority.get(TicketPriority.HIGH, 0),
                        "critical": open_tickets_by_priority.get(TicketPriority.CRITICAL, 0),
                    },
                },
                "disputes": {"open": open_disputes},
                "approvals": {
                    "owner_applications_pending": pending_applications,
                    "stations_pending_review": pending_stations,
                },
                "alerts": alerts,
            }
        )

    def _critical_alerts(self, now):
        """Most urgent items across domains, newest first."""
        alerts = []

        critical_tickets = MaintenanceTicket.objects.filter(
            priority=TicketPriority.CRITICAL
        ).exclude(status__in=[TicketStatus.RESOLVED, TicketStatus.CANCELLED]).select_related("station")[:5]
        for t in critical_tickets:
            alerts.append(
                {
                    "severity": "critical",
                    "kind": "maintenance",
                    "title": f"Critical maintenance: {t.title}",
                    "detail": f"{t.station.name} - ticket #{t.pk}",
                    "created_at": t.created_at,
                }
            )

        offline_stations = (
            Station.objects.annotate(
                offline=Count(
                    "connectors",
                    filter=Q(connectors__status=ConnectorStatus.OFFLINE),
                    distinct=True,
                ),
                total=Count("connectors", distinct=True),
            )
            .filter(total__gt=0, offline=Count("connectors", distinct=True))
            .select_related("owner")[:5]
        )
        for s in offline_stations:
            alerts.append(
                {
                    "severity": "high",
                    "kind": "network",
                    "title": f"Station fully offline: {s.name}",
                    "detail": f"All {s.total} chargers offline ({s.city})",
                    "created_at": s.updated_at,
                }
            )

        recent_failed_payments = Payment.objects.filter(
            status=PaymentStatus.FAILED
        ).select_related("user")[:5]
        for p in recent_failed_payments:
            alerts.append(
                {
                    "severity": "high",
                    "kind": "payment",
                    "title": f"Failed payment ${p.amount}",
                    "detail": f"user {p.user.email}",
                    "created_at": p.updated_at,
                }
            )

        unresolved_conflicts = Dispute.objects.filter(status=DisputeStatus.OPEN).select_related("user")[:5]
        for d in unresolved_conflicts:
            alerts.append(
                {
                    "severity": "medium",
                    "kind": "dispute",
                    "title": f"Open dispute: {d.subject}",
                    "detail": f"user {d.user.email}",
                    "created_at": d.created_at,
                }
            )

        alerts.sort(key=lambda a: a["created_at"] or now, reverse=True)
        return alerts[:12]


class AdminReconciliationView(APIView):
    """Financial reconciliation summary computed from authoritative records."""

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        payments = Payment.objects.aggregate(
            gross=Sum("amount", filter=Q(status=PaymentStatus.COMPLETED)),
            fees=Sum("platform_fee", filter=Q(status=PaymentStatus.COMPLETED)),
            owner_share=Sum("owner_payout", filter=Q(status=PaymentStatus.COMPLETED)),
            refunded=Sum("amount", filter=Q(status=PaymentStatus.REFUNDED)),
            by_status=Count("id"),
        )
        counts = dict(
            Payment.objects.values_list("status")
            .annotate(c=Count("id"))
            .values_list("status", "c")
        )
        payouts = dict(
            Payout.objects.values_list("status")
            .annotate(c=Count("id"), s=Sum("amount"))
            .values_list("status", "s")
        )
        payout_counts = dict(
            Payout.objects.values_list("status").annotate(c=Count("id")).values_list("status", "c")
        )

        gross = payments["gross"] or 0
        fees = payments["fees"] or 0
        owner_share = payments["owner_share"] or 0
        paid_out = payouts.get(PayoutStatus.COMPLETED) or 0
        pending_payouts = (payouts.get(PayoutStatus.REQUESTED) or 0) + (
            payouts.get(PayoutStatus.PROCESSING) or 0
        )
        outstanding_owner_balance = owner_share - paid_out - pending_payouts

        revenue_trend = (
            ChargingSession.objects.filter(status=SessionStatus.COMPLETED)
            .annotate(day=TruncDay("end_time"))
            .values("day")
            .order_by("-day")
            .annotate(revenue=Sum("total_cost"), sessions=Count("id"))[:30]
        )

        return Response(
            {
                "payments": {
                    "completed_count": counts.get(PaymentStatus.COMPLETED, 0),
                    "pending_count": counts.get(PaymentStatus.PENDING, 0),
                    "failed_count": counts.get(PaymentStatus.FAILED, 0),
                    "refunded_count": counts.get(PaymentStatus.REFUNDED, 0),
                    "gross_volume": str(gross),
                    "platform_fees": str(fees),
                    "owner_share": str(owner_share),
                    "refunded_volume": str(payments["refunded"] or 0),
                },
                "payouts": {
                    "paid_out": str(paid_out),
                    "pending_amount": str(pending_payouts),
                    "requested_count": payout_counts.get(PayoutStatus.REQUESTED, 0),
                    "processing_count": payout_counts.get(PayoutStatus.PROCESSING, 0),
                    "outstanding_owner_balance": str(outstanding_owner_balance),
                },
                "revenue_last_30_days": [
                    {
                        "date": row["day"].date().isoformat(),
                        "revenue": str(row["revenue"]),
                        "sessions": row["sessions"],
                    }
                    for row in revenue_trend
                ],
            }
        )


class AdminNetworkView(APIView):
    """Compact per-station network status for the admin map.

    Returns one row per station with connector status rollups so the
    frontend renders a handful of markers instead of thousands of DOM nodes.
    """

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        stations = (
            Station.objects.select_related("owner")
            .annotate(
                total_connectors=Count("connectors", distinct=True),
                available=Count(
                    "connectors",
                    filter=Q(connectors__status=ConnectorStatus.AVAILABLE),
                    distinct=True,
                ),
                occupied=Count(
                    "connectors",
                    filter=Q(connectors__status=ConnectorStatus.OCCUPIED),
                    distinct=True,
                ),
                offline=Count(
                    "connectors",
                    filter=Q(connectors__status=ConnectorStatus.OFFLINE),
                    distinct=True,
                ),
                maintenance=Count(
                    "connectors",
                    filter=Q(connectors__status=ConnectorStatus.MAINTENANCE),
                    distinct=True,
                ),
                active_sessions=Count(
                    "charging_sessions",
                    filter=Q(charging_sessions__status=SessionStatus.IN_PROGRESS),
                    distinct=True,
                ),
            )
            .order_by("name")
        )

        rows = []
        for s in stations:
            rows.append(
                {
                    "id": s.id,
                    "name": s.name,
                    "city": s.city,
                    "latitude": str(s.latitude),
                    "longitude": str(s.longitude),
                    "station_status": s.status,
                    "total_connectors": s.total_connectors,
                    "available": s.available,
                    "occupied": s.occupied,
                    "offline": s.offline,
                    "maintenance": s.maintenance,
                    "active_sessions": s.active_sessions,
                    # health: online share of chargers; offline-heavy = degraded
                    "health": round(
                        (
                            (s.available + s.occupied)
                            / s.total_connectors
                            * 100
                        )
                        if s.total_connectors
                        else 0
                    ),
                }
            )

        return Response({"stations": rows, "count": len(rows)})


class AdminAnalyticsView(APIView):
    """Platform-wide analytics: growth, activity and utilization."""

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        now = timezone.now()
        day_ago = now - timedelta(days=1)
        week_ago = now - timedelta(days=7)

        users_by_role = dict(
            User.objects.values_list("role").annotate(c=Count("id")).values_list("role", "c")
        )
        new_users_24h = User.objects.filter(date_joined__gte=day_ago).count()
        new_users_7d = User.objects.filter(date_joined__gte=week_ago).count()

        sessions = ChargingSession.objects.filter(status=SessionStatus.COMPLETED)
        totals = sessions.aggregate(
            count=Count("id"),
            energy=Sum("energy_delivered_kwh"),
            revenue=Sum("total_cost"),
            avg_energy=Avg("energy_delivered_kwh"),
        )

        utilization_rows = list(
            Connector.objects.values("status").annotate(c=Count("id")).values_list("status", "c")
        )
        total_c = sum(v for _, v in utilization_rows) or 1
        occupied = dict(utilization_rows).get(ConnectorStatus.OCCUPIED, 0)

        top_stations = (
            Station.objects.annotate(
                session_count=Count(
                    "charging_sessions", filter=Q(charging_sessions__status=SessionStatus.COMPLETED)
                ),
                revenue=Sum(
                    "charging_sessions__total_cost",
                    filter=Q(charging_sessions__status=SessionStatus.COMPLETED),
                ),
            )
            .filter(session_count__gt=0)
            .order_by("-session_count")[:5]
        )

        signup_trend = (
            User.objects.annotate(day=TruncDay("date_joined"))
            .values("day")
            .order_by("-day")
            .annotate(signups=Count("id"))[:14]
        )

        unread_notifications = Notification.objects.filter(is_read=False).count()

        return Response(
            {
                "generated_at": now,
                "users": {
                    "total": sum(users_by_role.values()),
                    "by_role": users_by_role,
                    "new_24h": new_users_24h,
                    "new_7d": new_users_7d,
                },
                "sessions": {
                    "total_completed": totals["count"],
                    "energy_kwh": str(totals["energy"] or 0),
                    "avg_energy_kwh": str(totals["avg_energy"] or 0),
                    "gross_revenue": str(totals["revenue"] or 0),
                },
                "utilization_percent": round((occupied / total_c) * 100),
                "top_stations": [
                    {
                        "id": s.id,
                        "name": s.name,
                        "city": s.city,
                        "sessions": s.session_count,
                        "revenue": str(s.revenue or 0),
                    }
                    for s in top_stations
                ],
                "signup_trend_14d": [
                    {"date": row["day"].date().isoformat(), "signups": row["signups"]}
                    for row in signup_trend
                ],
                "unread_notifications": unread_notifications,
            }
        )
