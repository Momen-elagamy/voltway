from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.charging.models import ChargingSession, SessionStatus
from apps.stations.models import Connector, ConnectorStatus


@transaction.atomic
def start_session(driver, station_id, connector_id, vehicle_id=None, booking=None):
    connector = Connector.objects.select_for_update().get(id=connector_id)

    if connector.status != ConnectorStatus.AVAILABLE:
        raise ValueError("Connector is not available.")

    if connector.station_id != station_id:
        raise ValueError("Connector does not belong to this station.")

    connector.status = ConnectorStatus.OCCUPIED
    connector.save(update_fields=["status", "updated_at"])

    session = ChargingSession.objects.create(
        booking=booking,
        station_id=station_id,
        connector_id=connector_id,
        driver=driver,
        vehicle_id=vehicle_id,
        status=SessionStatus.IN_PROGRESS,
        start_time=timezone.now(),
    )

    return session


@transaction.atomic
def stop_session(session_id, energy_kwh):
    session = ChargingSession.objects.select_for_update().get(id=session_id)

    if session.status != SessionStatus.IN_PROGRESS:
        raise ValueError("Session is not in progress.")

    from apps.pricing.services import resolve_price
    price_result = resolve_price(
        station_id=session.station_id,
        energy_kwh=energy_kwh,
        duration_minutes=session.duration_minutes,
    )

    from decimal import Decimal
    total_cost = Decimal(price_result["total"])
    session_fee = Decimal(price_result["session_fee"])
    idle_fee = Decimal(price_result["idle_fee"])

    session.status = SessionStatus.COMPLETED
    session.end_time = timezone.now()
    session.energy_delivered_kwh = energy_kwh
    session.total_cost = total_cost
    session.session_fee = session_fee
    session.idle_fee = idle_fee
    session.save(update_fields=[
        "status", "end_time", "energy_delivered_kwh",
        "total_cost", "session_fee", "idle_fee", "updated_at",
    ])

    Connector.objects.filter(id=session.connector_id).update(
        status=ConnectorStatus.AVAILABLE
    )

    if session.booking:
        from apps.bookings.services import complete_booking
        complete_booking(session.booking, energy_kwh=energy_kwh, total_cost=total_cost)

    return session


@transaction.atomic
def fail_session(session_id, reason=""):
    session = ChargingSession.objects.select_for_update().get(id=session_id)

    if session.status != SessionStatus.IN_PROGRESS:
        raise ValueError("Session is not in progress.")

    session.status = SessionStatus.FAILED
    session.end_time = timezone.now()
    session.save(update_fields=["status", "end_time", "updated_at"])

    Connector.objects.filter(id=session.connector_id).update(
        status=ConnectorStatus.AVAILABLE
    )

    return session
