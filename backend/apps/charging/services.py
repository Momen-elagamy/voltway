from decimal import Decimal

import logging

from django.db import transaction
from django.utils import timezone

from apps.charging.models import ChargingSession, SessionStatus
from apps.stations.models import Connector, ConnectorStatus

logger = logging.getLogger("voltway.charging")


@transaction.atomic
def start_session(driver, station_id, connector_id, vehicle_id=None, booking=None):
    from apps.owner.live import (
        broadcast_charger_status,
        broadcast_session_event,
    )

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

    if booking is not None:
        # Starting a session is proof of arrival: advance the booking through
        # its state machine so it can later be completed by stop_session.
        from apps.bookings.models import BookingStatus
        from apps.bookings.services import confirm_booking, start_booking

        refreshed = type(booking).objects.select_for_update().get(pk=booking.pk)
        if refreshed.status == BookingStatus.PENDING:
            confirm_booking(refreshed)
            refreshed = type(booking).objects.select_for_update().get(pk=booking.pk)
        if refreshed.status == BookingStatus.CONFIRMED:
            start_booking(refreshed)

    broadcast_charger_status(station_id, connector_id, ConnectorStatus.OCCUPIED)
    broadcast_session_event("session.started", session)

    _notify_async_session_started(session, connector)

    return session


MAX_SESSION_ENERGY_KWH = Decimal("1000.00")


@transaction.atomic
def stop_session(session_id, energy_kwh, payment_method="credit_card"):
    from decimal import InvalidOperation

    from apps.owner.live import (
        broadcast_charger_status,
        broadcast_session_event,
    )

    session = ChargingSession.objects.select_for_update().get(id=session_id)

    if session.status != SessionStatus.IN_PROGRESS:
        raise ValueError("Session is not in progress.")

    if isinstance(energy_kwh, str):
        energy_kwh = energy_kwh.strip()
    try:
        energy_kwh = Decimal(str(energy_kwh))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("energy_kwh must be a valid number.")
    if energy_kwh <= 0:
        raise ValueError("energy_kwh must be greater than zero.")
    if energy_kwh > MAX_SESSION_ENERGY_KWH:
        raise ValueError(f"energy_kwh cannot exceed {MAX_SESSION_ENERGY_KWH} kWh.")

    from apps.pricing.services import resolve_price
    price_result = resolve_price(
        station_id=session.station_id,
        energy_kwh=energy_kwh,
        duration_minutes=session.duration_minutes,
    )

    total_cost = Decimal(price_result["total"])
    session_fee = Decimal(price_result["session_fee"])
    idle_fee = Decimal(price_result["idle_fee"])

    # Authoritative financial record: a completed session always produces a
    # Payment with the fee split computed server-side.
    from apps.payments.services import complete_payment, create_payment

    payment = create_payment(
        user=session.driver,
        amount=total_cost,
        payment_method=payment_method,
        charging_session=session,
        booking=session.booking,
    )

    if payment_method == "wallet":
        from apps.wallet.services import debit as wallet_debit

        # Raises ValueError (rolling back everything) when funds are short.
        wallet_debit(
            session.driver,
            total_cost,
            payment=payment,
            description=f"Charging at {session.station.name}",
        )

    complete_payment(payment.id)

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

    broadcast_charger_status(session.station_id, session.connector_id, ConnectorStatus.AVAILABLE)
    broadcast_session_event("session.completed", session, extra={
        "energy_kwh": str(energy_kwh),
        "total_cost": str(total_cost),
    })

    _notify_async_session_complete(session)

    if session.booking:
        from apps.bookings.services import complete_booking
        complete_booking(session.booking, energy_kwh=energy_kwh, total_cost=total_cost)

    return session


def _notify_async_session_started(session, connector):
    try:
        from apps.notifications.tasks import send_notification_task
        send_notification_task.delay(
            session.driver_id,
            "charging_started",
            "Charging started",
            f"Your charging session at {session.station.name} has started.",
            related_session=session.id,
            related_station=session.station_id,
        )
    except Exception:
        logger.debug("notify.session_started_failed", exc_info=True)


def _notify_async_session_complete(session):
    """Best-effort driver notification about the completed charge."""
    try:
        from apps.notifications.tasks import send_notification_task

        send_notification_task.delay(
            session.driver_id,
            "charging_completed",
            "Charging complete",
            f"Your session at {session.station.name} used "
            f"{session.energy_delivered_kwh} kWh for ${session.total_cost}.",
            related_session=session.id,
            related_station=session.station_id,
        )
    except Exception:
        logger.debug("notify.session_completed_failed", exc_info=True)


@transaction.atomic
def fail_session(session_id, reason=""):
    from apps.owner.live import (
        broadcast_charger_status,
        broadcast_session_event,
    )

    session = ChargingSession.objects.select_for_update().get(id=session_id)

    if session.status != SessionStatus.IN_PROGRESS:
        raise ValueError("Session is not in progress.")

    session.status = SessionStatus.FAILED
    session.end_time = timezone.now()
    session.save(update_fields=["status", "end_time", "updated_at"])

    Connector.objects.filter(id=session.connector_id).update(
        status=ConnectorStatus.AVAILABLE
    )

    broadcast_charger_status(session.station_id, session.connector_id, ConnectorStatus.AVAILABLE)
    broadcast_session_event("session.updated", session, extra={"status": SessionStatus.FAILED})

    return session
