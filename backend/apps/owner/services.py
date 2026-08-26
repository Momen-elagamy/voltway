from decimal import Decimal

from django.db.models import Avg, Count, Sum, Q, F
from django.utils import timezone


def get_dashboard_stats(owner):
    from apps.stations.models import Station, Connector, ConnectorStatus
    from apps.charging.models import ChargingSession, SessionStatus
    from apps.reviews.models import Review

    stations = Station.objects.filter(owner=owner)

    total_stations = stations.count()
    connector_status_counts = dict(
        Connector.objects.filter(station__owner=owner)
        .values_list("status")
        .annotate(c=Count("id"))
        .values_list("status", "c")
    )
    total_connectors = sum(connector_status_counts.values())
    charging_connectors = connector_status_counts.get(ConnectorStatus.OCCUPIED, 0)
    offline_connectors = connector_status_counts.get(ConnectorStatus.OFFLINE, 0)
    maintenance_connectors = connector_status_counts.get(ConnectorStatus.MAINTENANCE, 0)

    occupancy = 0
    if total_connectors > 0:
        occupancy = round((charging_connectors / total_connectors) * 100)

    session_stats = ChargingSession.objects.filter(station__owner=owner).aggregate(
        total_sessions=Count("id"),
        total_revenue=Sum("total_cost", filter=Q(status=SessionStatus.COMPLETED)),
    )
    total_sessions = session_stats["total_sessions"]
    total_revenue = session_stats["total_revenue"] or Decimal("0.00")

    avg_rating = Review.objects.filter(station__owner=owner).aggregate(
        avg=Avg("rating")
    )["avg"]

    return {
        "total_stations": total_stations,
        "total_sessions": total_sessions,
        "total_revenue": str(total_revenue),
        "active_connectors": total_connectors - offline_connectors,
        "total_connectors": total_connectors,
        "occupancy": occupancy,
        "average_rating": round(float(avg_rating), 1) if avg_rating else 0,
        "charging_connectors": charging_connectors,
        "offline_connectors": offline_connectors,
        "maintenance_connectors": maintenance_connectors,
    }


def get_revenue_chart_data(owner, days=7):
    from django.db.models import Sum
    from django.db.models.functions import TruncDay

    from apps.charging.models import ChargingSession, SessionStatus

    today = timezone.now().date()
    start = today - timezone.timedelta(days=days - 1)

    rows = (
        ChargingSession.objects.filter(
            station__owner=owner,
            status=SessionStatus.COMPLETED,
            end_time__date__gte=start,
        )
        .annotate(day_bucket=TruncDay("end_time"))
        .values("day_bucket")
        .annotate(revenue=Sum("total_cost"))
    )
    revenue_by_date = {
        row["day_bucket"].date(): row["revenue"] or Decimal("0.00") for row in rows
    }

    data = []
    for i in range(days - 1, -1, -1):
        day = today - timezone.timedelta(days=i)
        data.append({
            "date": day.isoformat(),
            "day": day.strftime("%A"),
            "revenue": str(revenue_by_date.get(day, Decimal("0.00"))),
        })
    return data


def get_charger_status_summary(owner):
    from apps.stations.models import Connector, ConnectorStatus

    status_counts = dict(
        Connector.objects.filter(station__owner=owner)
        .values_list("status")
        .annotate(c=Count("id"))
        .values_list("status", "c")
    )
    return {
        "available": status_counts.get(ConnectorStatus.AVAILABLE, 0),
        "charging": status_counts.get(ConnectorStatus.OCCUPIED, 0),
        "offline": status_counts.get(ConnectorStatus.OFFLINE, 0),
        "maintenance": status_counts.get(ConnectorStatus.MAINTENANCE, 0),
    }


def get_revenue_summary(owner):
    from apps.charging.models import ChargingSession, SessionStatus
    from apps.payments.models import Payment, PaymentStatus

    sessions = ChargingSession.objects.filter(
        station__owner=owner, status=SessionStatus.COMPLETED
    )
    total_revenue = sessions.aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")

    payments = Payment.objects.filter(
        charging_session__station__owner=owner,
        status=PaymentStatus.COMPLETED,
    )
    platform_fees = payments.aggregate(total=Sum("platform_fee"))["total"] or Decimal("0.00")
    net_revenue = total_revenue - platform_fees

    return {
        "total_revenue": str(total_revenue),
        "platform_fees": str(platform_fees),
        "net_revenue": str(net_revenue),
    }


def get_revenue_by_period(owner, period="daily"):
    from django.db.models import Sum
    from django.db.models.functions import TruncDay, TruncMonth, TruncWeek

    from apps.charging.models import ChargingSession, SessionStatus

    today = timezone.now().date()
    sessions = ChargingSession.objects.filter(
        station__owner=owner, status=SessionStatus.COMPLETED
    )

    if period == "daily":
        start = today - timezone.timedelta(days=29)
        rows = (
            sessions.filter(end_time__date__gte=start)
            .annotate(bucket=TruncDay("end_time"))
            .values("bucket")
            .annotate(revenue=Sum("total_cost"))
        )
        revenue_by_date = {
            row["bucket"].date(): row["revenue"] or Decimal("0.00") for row in rows
        }
        return [
            {
                "date": (today - timezone.timedelta(days=i)).isoformat(),
                "revenue": str(revenue_by_date.get(today - timezone.timedelta(days=i), Decimal("0.00"))),
            }
            for i in range(29, -1, -1)
        ]

    if period == "weekly":
        start = today - timezone.timedelta(weeks=11)
        rows = (
            sessions.filter(end_time__date__gte=start)
            .annotate(bucket=TruncWeek("end_time"))
            .values("bucket")
            .annotate(revenue=Sum("total_cost"))
        )
        revenue_by_week = {row["bucket"].date(): row["revenue"] or Decimal("0.00") for row in rows}
        data = []
        for i in range(11, -1, -1):
            week_start = today - timezone.timedelta(weeks=i)
            # Align to Monday, matching TruncWeek semantics.
            week_start -= timezone.timedelta(days=week_start.weekday())
            week_end = week_start + timezone.timedelta(days=6)
            data.append({
                "period": f"{week_start.isoformat()} to {week_end.isoformat()}",
                "revenue": str(revenue_by_week.get(week_start, Decimal("0.00"))),
            })
        return data

    if period == "monthly":
        from dateutil.relativedelta import relativedelta

        current = today.replace(day=1)
        start = current - relativedelta(months=11)
        rows = (
            sessions.filter(end_time__date__gte=start)
            .annotate(bucket=TruncMonth("end_time"))
            .values("bucket")
            .annotate(revenue=Sum("total_cost"))
        )
        revenue_by_month = {row["bucket"].date(): row["revenue"] or Decimal("0.00") for row in rows}
        data = []
        for i in range(11, -1, -1):
            month_start = current - relativedelta(months=i)
            data.append({
                "date": month_start.isoformat(),
                "revenue": str(revenue_by_month.get(month_start, Decimal("0.00"))),
            })
        return data

    return []


def get_revenue_by_station(owner):
    from django.db.models import Sum

    from apps.charging.models import ChargingSession, SessionStatus
    from apps.stations.models import Station

    revenue_rows = (
        ChargingSession.objects.filter(
            station__owner=owner, status=SessionStatus.COMPLETED
        )
        .values("station_id", "station__name")
        .annotate(revenue=Sum("total_cost"))
    )
    revenue_by_station = {row["station_id"]: row["revenue"] or Decimal("0.00") for row in revenue_rows}

    return [
        {
            "station_id": station.id,
            "station_name": station.name,
            "revenue": str(revenue_by_station.get(station.id, Decimal("0.00"))),
        }
        for station in Station.objects.filter(owner=owner).order_by("name")
    ]


def get_payout_balance(owner):
    from apps.payouts.models import Payout, PayoutStatus
    from apps.charging.models import ChargingSession, SessionStatus

    total_earned = ChargingSession.objects.filter(
        station__owner=owner, status=SessionStatus.COMPLETED
    ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")

    paid_out = Payout.objects.filter(
        owner=owner, status=PayoutStatus.COMPLETED
    ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

    pending = Payout.objects.filter(
        owner=owner, status__in=[PayoutStatus.REQUESTED, PayoutStatus.PROCESSING]
    ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

    available = total_earned - paid_out - pending

    return {
        "available_balance": str(max(available, Decimal("0.00"))),
        "pending": str(pending),
        "paid": str(paid_out),
        "total_earned": str(total_earned),
    }


def generate_report(owner, report_type, start_date=None, end_date=None):
    from django.db.models import Sum

    from apps.charging.models import ChargingSession, SessionStatus

    sessions = ChargingSession.objects.filter(station__owner=owner, status=SessionStatus.COMPLETED)

    if start_date:
        sessions = sessions.filter(start_time__date__gte=start_date)
    if end_date:
        sessions = sessions.filter(end_time__date__lte=end_date)

    totals = sessions.aggregate(
        total_sessions=Count("id"),
        total_energy=Sum("energy_delivered_kwh"),
        total_revenue=Sum("total_cost"),
    )

    base = {
        "report_type": report_type,
        "generated_at": timezone.now().isoformat(),
        "total_sessions": totals["total_sessions"],
        "total_energy_kwh": str(totals["total_energy"] or Decimal("0")),
        "total_revenue": str(totals["total_revenue"] or Decimal("0")),
    }

    if report_type == "revenue":
        revenue_rows = (
            sessions.values("station_id", "station__name")
            .annotate(
                station_sessions=Count("id"),
                station_revenue=Sum("total_cost"),
            )
        )
        base["by_station"] = [
            {
                "station_id": row["station_id"],
                "station_name": row["station__name"],
                "sessions": row["station_sessions"],
                "revenue": str(row["station_revenue"] or Decimal("0")),
            }
            for row in revenue_rows
        ]

    elif report_type == "utilization":
        from apps.stations.models import Connector, ConnectorStatus
        status_counts = dict(
            Connector.objects.filter(station__owner=owner)
            .values_list("status")
            .annotate(c=Count("id"))
            .values_list("status", "c")
        )
        base["total_connectors"] = sum(status_counts.values())
        base["by_status"] = {
            "available": status_counts.get(ConnectorStatus.AVAILABLE, 0),
            "occupied": status_counts.get(ConnectorStatus.OCCUPIED, 0),
            "offline": status_counts.get(ConnectorStatus.OFFLINE, 0),
            "maintenance": status_counts.get(ConnectorStatus.MAINTENANCE, 0),
        }

    elif report_type == "maintenance":
        from apps.maintenance.models import MaintenanceTicket
        tickets = MaintenanceTicket.objects.filter(station__owner=owner)
        if start_date:
            tickets = tickets.filter(created_at__date__gte=start_date)
        if end_date:
            tickets = tickets.filter(created_at__date__lte=end_date)
        base["total_tickets"] = tickets.count()
        base["by_status"] = dict(tickets.values_list("status").annotate(c=Count("id")).values_list("status", "c"))

    return base
