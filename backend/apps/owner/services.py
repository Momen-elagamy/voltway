from decimal import Decimal

from django.db.models import Avg, Count, Sum, Q, F
from django.utils import timezone


def get_dashboard_stats(owner):
    from apps.stations.models import Station, Connector, ConnectorStatus
    from apps.charging.models import ChargingSession, SessionStatus
    from apps.reviews.models import Review

    stations = Station.objects.filter(owner=owner)
    station_ids = stations.values_list("id", flat=True)

    total_stations = stations.count()
    connectors = Connector.objects.filter(station__owner=owner)
    total_connectors = connectors.count()
    active_connectors = connectors.exclude(status=ConnectorStatus.OFFLINE).count()
    charging_connectors = connectors.filter(status=ConnectorStatus.OCCUPIED).count()

    occupancy = 0
    if total_connectors > 0:
        occupancy = round((charging_connectors / total_connectors) * 100)

    sessions = ChargingSession.objects.filter(station__owner=owner)
    total_sessions = sessions.count()
    total_revenue = sessions.filter(status=SessionStatus.COMPLETED).aggregate(
        total=Sum("total_cost")
    )["total"] or Decimal("0.00")

    avg_rating = Review.objects.filter(station__owner=owner).aggregate(
        avg=Avg("rating")
    )["avg"]

    return {
        "total_stations": total_stations,
        "total_sessions": total_sessions,
        "total_revenue": str(total_revenue),
        "active_connectors": active_connectors,
        "total_connectors": total_connectors,
        "occupancy": occupancy,
        "average_rating": round(float(avg_rating), 1) if avg_rating else 0,
        "charging_connectors": charging_connectors,
        "offline_connectors": connectors.filter(status=ConnectorStatus.OFFLINE).count(),
        "maintenance_connectors": connectors.filter(status=ConnectorStatus.MAINTENANCE).count(),
    }


def get_revenue_chart_data(owner, days=7):
    from apps.charging.models import ChargingSession, SessionStatus

    today = timezone.now().date()
    data = []
    for i in range(days - 1, -1, -1):
        day = today - timezone.timedelta(days=i)
        day_start = timezone.make_aware(timezone.datetime.combine(day, timezone.datetime.min.time()))
        day_end = timezone.make_aware(timezone.datetime.combine(day, timezone.datetime.max.time()))

        revenue = ChargingSession.objects.filter(
            station__owner=owner,
            status=SessionStatus.COMPLETED,
            end_time__date=day,
        ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")

        data.append({
            "date": day.isoformat(),
            "day": day.strftime("%A"),
            "revenue": str(revenue),
        })
    return data


def get_charger_status_summary(owner):
    from apps.stations.models import Connector, ConnectorStatus

    connectors = Connector.objects.filter(station__owner=owner)
    return {
        "available": connectors.filter(status=ConnectorStatus.AVAILABLE).count(),
        "charging": connectors.filter(status=ConnectorStatus.OCCUPIED).count(),
        "offline": connectors.filter(status=ConnectorStatus.OFFLINE).count(),
        "maintenance": connectors.filter(status=ConnectorStatus.MAINTENANCE).count(),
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
    from apps.charging.models import ChargingSession, SessionStatus

    today = timezone.now().date()
    data = []

    if period == "daily":
        for i in range(29, -1, -1):
            day = today - timezone.timedelta(days=i)
            revenue = ChargingSession.objects.filter(
                station__owner=owner,
                status=SessionStatus.COMPLETED,
                end_time__date=day,
            ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")
            data.append({"date": day.isoformat(), "revenue": str(revenue)})

    elif period == "weekly":
        for i in range(11, -1, -1):
            week_start = today - timezone.timedelta(weeks=i)
            week_end = week_start + timezone.timedelta(days=6)
            revenue = ChargingSession.objects.filter(
                station__owner=owner,
                status=SessionStatus.COMPLETED,
                end_time__date__gte=week_start,
                end_time__date__lte=week_end,
            ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")
            data.append({
                "period": f"{week_start.isoformat()} to {week_end.isoformat()}",
                "revenue": str(revenue),
            })

    elif period == "monthly":
        from dateutil.relativedelta import relativedelta
        current = today.replace(day=1)
        for i in range(11, -1, -1):
            month_start = current - relativedelta(months=i)
            if month_start.month == 12:
                month_end = month_start.replace(year=month_start.year + 1, month=1) - timezone.timedelta(days=1)
            else:
                month_end = month_start.replace(month=month_start.month + 1) - timezone.timedelta(days=1)
            revenue = ChargingSession.objects.filter(
                station__owner=owner,
                status=SessionStatus.COMPLETED,
                end_time__date__gte=month_start,
                end_time__date__lte=month_end,
            ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")
            data.append({"date": month_start.isoformat(), "revenue": str(revenue)})

    return data


def get_revenue_by_station(owner):
    from apps.charging.models import ChargingSession, SessionStatus
    from apps.stations.models import Station

    stations = Station.objects.filter(owner=owner)
    data = []
    for station in stations:
        revenue = ChargingSession.objects.filter(
            station=station, status=SessionStatus.COMPLETED
        ).aggregate(total=Sum("total_cost"))["total"] or Decimal("0.00")
        data.append({
            "station_id": station.id,
            "station_name": station.name,
            "revenue": str(revenue),
        })
    return data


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
    from apps.charging.models import ChargingSession, SessionStatus
    from apps.stations.models import Station

    stations = Station.objects.filter(owner=owner)
    sessions = ChargingSession.objects.filter(station__owner=owner, status=SessionStatus.COMPLETED)

    if start_date:
        sessions = sessions.filter(start_time__date__gte=start_date)
    if end_date:
        sessions = sessions.filter(end_time__date__lte=end_date)

    base = {
        "report_type": report_type,
        "generated_at": timezone.now().isoformat(),
        "total_sessions": sessions.count(),
        "total_energy_kwh": str(sessions.aggregate(total=Sum("energy_delivered_kwh"))["total"] or Decimal("0")),
        "total_revenue": str(sessions.aggregate(total=Sum("total_cost"))["total"] or Decimal("0")),
    }

    if report_type == "revenue":
        base["by_station"] = []
        for station in stations:
            st = sessions.filter(station=station)
            base["by_station"].append({
                "station_id": station.id,
                "station_name": station.name,
                "sessions": st.count(),
                "revenue": str(st.aggregate(total=Sum("total_cost"))["total"] or Decimal("0")),
            })

    elif report_type == "utilization":
        from apps.stations.models import Connector, ConnectorStatus
        connectors = Connector.objects.filter(station__owner=owner)
        base["total_connectors"] = connectors.count()
        base["by_status"] = {
            "available": connectors.filter(status=ConnectorStatus.AVAILABLE).count(),
            "occupied": connectors.filter(status=ConnectorStatus.OCCUPIED).count(),
            "offline": connectors.filter(status=ConnectorStatus.OFFLINE).count(),
            "maintenance": connectors.filter(status=ConnectorStatus.MAINTENANCE).count(),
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
