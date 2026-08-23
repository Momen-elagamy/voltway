from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.bookings.models import Booking, BookingStatus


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
    from django.contrib.auth import get_user_model

    connector = Connector.objects.select_for_update().get(id=connector_id)

    if connector.status != ConnectorStatus.AVAILABLE:
        raise ValueError("Connector is not available.")

    if connector.station_id != station_id:
        raise ValueError("Connector does not belong to this station.")

    conflict = Booking.objects.filter(
        connector_id=connector_id,
        status__in=[BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE],
        start_time__lte=start_time,
    ).exclude(
        end_time__isnull=False,
        end_time__lte=start_time,
    ).exists()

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

    return booking


@transaction.atomic
def confirm_booking(booking):
    validate_status_transition(booking.status, BookingStatus.CONFIRMED)
    booking.status = BookingStatus.CONFIRMED
    booking.save(update_fields=["status", "updated_at"])
    return booking


@transaction.atomic
def cancel_booking(booking):
    validate_status_transition(booking.status, BookingStatus.CANCELLED)
    booking.status = BookingStatus.CANCELLED
    booking.save(update_fields=["status", "updated_at"])
    return booking


@transaction.atomic
def start_booking(booking):
    validate_status_transition(booking.status, BookingStatus.ACTIVE)
    booking.status = BookingStatus.ACTIVE
    booking.save(update_fields=["status", "updated_at"])
    return booking


@transaction.atomic
def complete_booking(booking, energy_kwh=Decimal("0.00"), total_cost=Decimal("0.00")):
    validate_status_transition(booking.status, BookingStatus.COMPLETED)
    booking.status = BookingStatus.COMPLETED
    booking.end_time = timezone.now()
    booking.energy_delivered_kwh = energy_kwh
    booking.total_cost = total_cost
    booking.save(update_fields=["status", "end_time", "energy_delivered_kwh", "total_cost", "updated_at"])
    return booking


@transaction.atomic
def mark_no_show(booking):
    validate_status_transition(booking.status, BookingStatus.NO_SHOW)
    booking.status = BookingStatus.NO_SHOW
    booking.save(update_fields=["status", "updated_at"])
    return booking
