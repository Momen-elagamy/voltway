import logging
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.bookings.models import Booking, BookingStatus

logger = logging.getLogger("voltway.bookings")

# How long after start_time a pending/confirmed booking may linger
# before the periodic expiry task cancels it.
BOOKING_EXPIRY_GRACE_MINUTES = 60

MAX_BOOKING_START_DAYS_AHEAD = 30

# Bookings are slot-based: until a session actually finishes (end_time set),
# the reservation is assumed to occupy this window starting at start_time.
DEFAULT_BOOKING_SLOT_MINUTES = 120


VALID_TRANSITIONS = {
    BookingStatus.PENDING: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
    BookingStatus.CONFIRMED: [BookingStatus.ACTIVE, BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
    BookingStatus.ACTIVE: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
    BookingStatus.COMPLETED: [],
    BookingStatus.CANCELLED: [],
    BookingStatus.NO_SHOW: [],
}


def validate_status_transition(current_status, new_status):
    allowed = VALID_TRANSITIONS.get(current_status, [])
    if new_status not in allowed:
        raise ValueError(
            f"Cannot transition from '{current_status}' to '{new_status}'. "
            f"Allowed transitions: {allowed}"
        )
    return True


@transaction.atomic
def create_booking(driver, station_id, connector_id, vehicle_id, start_time, notes=""):
    from apps.stations.models import Connector, ConnectorStatus

    if start_time < timezone.now() - timezone.timedelta(minutes=5):
        raise ValueError("Booking start time cannot be in the past.")

    max_start = timezone.now() + timezone.timedelta(days=MAX_BOOKING_START_DAYS_AHEAD)
    if start_time > max_start:
        raise ValueError(
            f"Booking start time cannot be more than {MAX_BOOKING_START_DAYS_AHEAD} days ahead."
        )

    connector = Connector.objects.select_for_update().select_related("station").get(id=connector_id)

    if connector.status != ConnectorStatus.AVAILABLE:
        raise ValueError("Connector is not available.")

    if connector.station_id != station_id:
        raise ValueError("Connector does not belong to this station.")

    # Overlap check in BOTH directions. A booking without end_time (never
    # started/completed) occupies [start_time, start_time + SLOT) only --
    # otherwise one stale reservation would block the connector forever.
    from django.db.models import DateTimeField, F
    from django.db.models.functions import Coalesce
    from django.db.models import Value

    slot = timezone.timedelta(minutes=DEFAULT_BOOKING_SLOT_MINUTES)
    new_start = start_time
    new_end = start_time + slot

    conflict = (
        Booking.objects.filter(
            connector_id=connector_id,
            status__in=[BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE],
        )
        .annotate(
            effective_end=Coalesce(
                "end_time",
                F("start_time") + Value(slot),
                output_field=DateTimeField(),
            ),
        )
        .filter(start_time__lt=new_end, effective_end__gt=new_start)
        .exists()
    )

    if conflict:
        raise ValueError("Connector is already booked for this time slot.")

    booking = Booking.objects.create(
        station_id=station_id,
        connector_id=connector_id,
        driver=driver,
        vehicle_id=vehicle_id,
        start_time=start_time,
        notes=notes,
        status=BookingStatus.PENDING,
    )

    logger.info(
        "booking.created booking=%s driver=%s connector=%s station=%s",
        booking.id, driver.pk, connector_id, station_id,
    )
    _notify_async(
        connector.station.owner_id,
        "booking_created",
        "New booking received",
        f"A new booking was placed for {connector.station.name}.",
        related_booking=booking.id,
        related_station=station_id,
    )

    try:
        from apps.owner.live import broadcast_booking_created
        broadcast_booking_created(booking)
    except Exception:
        logger.debug("live.booking_created_failed", exc_info=True)

    return booking


def _locked_booking(booking):
    """Re-fetch a booking with a row lock inside the caller's atomic block."""
    return Booking.objects.select_for_update().get(pk=booking.pk)


def _notify_async(recipient_id, notification_type, title, message, related_booking=None,
                  related_station=None, related_session=None):
    from apps.notifications.tasks import send_notification_task

    try:
        send_notification_task.delay(
            recipient_id, notification_type, title, message,
            related_booking, related_station, related_session,
        )
    except Exception as exc:
        # Broker down in development: fall back to synchronous delivery.
        is_broker_noise = "broker" in str(exc).lower() or "HELLO" in str(exc)
        logger.log(logging.DEBUG if is_broker_noise else logging.WARNING,
                   "Notification task queued synchronously (%s)", exc.__class__.__name__)
        try:
            from apps.notifications.services import send_notification_by_id
            send_notification_by_id(
                recipient_id, notification_type, title, message,
                related_booking_id=related_booking,
                related_station_id=related_station,
                related_session_id=related_session,
            )
        except Exception:
            logger.exception("Failed to deliver notification synchronously.")


def _driver_notify(booking, notification_type, title, message):
    _notify_async(
        booking.driver_id,
        notification_type,
        title,
        message,
        related_booking=booking.id,
        related_station=booking.station_id,
    )


def _broadcast_update(booking):
    try:
        from apps.owner.live import broadcast_booking_updated
        broadcast_booking_updated(booking)
    except Exception:
        logger.debug("live.booking_update_failed", exc_info=True)


@transaction.atomic
def confirm_booking(booking):
    booking = _locked_booking(booking)
    validate_status_transition(booking.status, BookingStatus.CONFIRMED)
    booking.status = BookingStatus.CONFIRMED
    booking.save(update_fields=["status", "updated_at"])
    logger.info("booking.confirmed booking=%s", booking.id)
    _driver_notify(booking, "booking_confirmed", "Booking confirmed", "Your booking has been confirmed by the station owner.")
    _broadcast_update(booking)
    return booking


@transaction.atomic
def cancel_booking(booking, cancelled_by=None):
    booking = _locked_booking(booking)
    validate_status_transition(booking.status, BookingStatus.CANCELLED)
    booking.status = BookingStatus.CANCELLED
    # end_time is intentionally left NULL: the slot never started, so it has no end.
    booking.save(update_fields=["status", "updated_at"])
    logger.info("booking.cancelled booking=%s by=%s", booking.id, cancelled_by)
    if cancelled_by != "system":
        _driver_notify(booking, "booking_cancelled", "Booking cancelled", "Your booking has been cancelled.")
    else:
        _driver_notify(
            booking,
            "booking_expired",
            "Booking expired",
            "Your booking was automatically cancelled because it was not used in time.",
        )
    _broadcast_update(booking)
    return booking


@transaction.atomic
def start_booking(booking):
    booking = _locked_booking(booking)
    validate_status_transition(booking.status, BookingStatus.ACTIVE)
    booking.status = BookingStatus.ACTIVE
    booking.save(update_fields=["status", "updated_at"])
    _broadcast_update(booking)
    return booking


@transaction.atomic
def complete_booking(booking, energy_kwh=Decimal("0.00"), total_cost=Decimal("0.00")):
    booking = _locked_booking(booking)
    validate_status_transition(booking.status, BookingStatus.COMPLETED)
    booking.status = BookingStatus.COMPLETED
    booking.end_time = timezone.now()
    booking.energy_delivered_kwh = energy_kwh
    booking.total_cost = total_cost
    booking.save(update_fields=["status", "end_time", "energy_delivered_kwh", "total_cost", "updated_at"])
    _driver_notify(
        booking,
        "charging_completed",
        "Charging complete",
        "Your charging session has finished. Thanks for charging with VoltWay!",
    )
    _broadcast_update(booking)
    return booking


@transaction.atomic
def mark_no_show(booking):
    booking = _locked_booking(booking)
    validate_status_transition(booking.status, BookingStatus.NO_SHOW)
    booking.status = BookingStatus.NO_SHOW
    # end_time stays NULL: the driver never plugged in, so there is no session end.
    booking.save(update_fields=["status", "updated_at"])
    logger.info("booking.no_show booking=%s", booking.id)
    _driver_notify(booking, "booking_no_show", "Booking marked as no-show", "You were marked as a no-show for this booking.")
    _broadcast_update(booking)
    return booking


@transaction.atomic
def expire_stale_bookings(now=None):
    """Auto-cancel bookings that were never confirmed/used past their slot.

    Returns (cancelled_count, no_show_count).
    """
    from django.contrib.auth import get_user_model

    now = now or timezone.now()
    cutoff = now - timezone.timedelta(minutes=BOOKING_EXPIRY_GRACE_MINUTES)

    stale_pending = list(
        Booking.objects.filter(status=BookingStatus.PENDING, start_time__lt=cutoff)
    )
    for booking in stale_pending:
        cancel_booking(booking, cancelled_by="system")

    stale_confirmed = list(
        Booking.objects.filter(status=BookingStatus.CONFIRMED, start_time__lt=cutoff)
    )
    for booking in stale_confirmed:
        mark_no_show(booking)

    if stale_pending or stale_confirmed:
        logger.info(
            "booking.expired pending_cancelled=%s confirmed_no_show=%s",
            len(stale_pending), len(stale_confirmed),
        )
    return len(stale_pending), len(stale_confirmed)
