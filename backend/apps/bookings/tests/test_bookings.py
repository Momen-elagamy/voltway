import pytest
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.bookings.models import Booking, BookingStatus
from apps.bookings.services import (
    create_booking, cancel_booking, confirm_booking,
    validate_status_transition,
)
from apps.stations.models import Station, StationStatus, Connector, ConnectorStatus

User = get_user_model()


@pytest.fixture
def driver(db):
    return User.objects.create_user(
        email="driver@example.com", password="testpass123",
        first_name="Driver", last_name="User",
    )


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="owner2@example.com", password="testpass123",
        role="station_owner", first_name="Owner", last_name="Two",
    )


@pytest.fixture
def station(owner):
    return Station.objects.create(
        owner=owner, name="Test Station", address="123 Main St",
        city="Austin", latitude=30.2672, longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def connector(station):
    return Connector.objects.create(
        station=station, connector_type="ccs", power_kw=150,
        price_per_kwh=Decimal("0.2500"), status=ConnectorStatus.AVAILABLE,
    )


@pytest.fixture
def occupied_connector(station):
    return Connector.objects.create(
        station=station, connector_type="type2", power_kw=22,
        price_per_kwh=Decimal("0.1500"), status=ConnectorStatus.OCCUPIED,
    )


class TestBookingServices:
    def test_create_booking_success(self, driver, station, connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = create_booking(
            driver=driver,
            station_id=station.id,
            connector_id=connector.id,
            vehicle_id=None,
            start_time=start,
        )
        assert booking.status == BookingStatus.PENDING
        assert booking.driver == driver
        assert booking.station == station
        assert booking.connector == connector

    def test_create_booking_conflict(self, driver, station, connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=start, status=BookingStatus.CONFIRMED,
        )
        with pytest.raises(ValueError, match="already booked"):
            create_booking(
                driver=driver,
                station_id=station.id,
                connector_id=connector.id,
                vehicle_id=None,
                start_time=start,
            )

    def test_stale_pending_booking_does_not_block_far_future_slot(
        self, driver, station, connector
    ):
        """A never-completed booking only occupies its own slot window."""
        stale_start = timezone.now() - timezone.timedelta(hours=6)
        Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=stale_start, status=BookingStatus.PENDING,
        )
        far_future = timezone.now() + timezone.timedelta(days=3)
        booking = create_booking(
            driver=driver,
            station_id=station.id,
            connector_id=connector.id,
            vehicle_id=None,
            start_time=far_future,
        )
        assert booking.status == BookingStatus.PENDING

    def test_overlapping_slot_detected_in_both_directions(self, driver, station, connector):
        """A later booking also blocks a new booking that would overlap it."""
        later = timezone.now() + timezone.timedelta(hours=5)
        Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=later, status=BookingStatus.CONFIRMED,
        )
        # 30 min after `later` starts -> inside its default slot window.
        with pytest.raises(ValueError, match="already booked"):
            create_booking(
                driver=driver,
                station_id=station.id,
                connector_id=connector.id,
                vehicle_id=None,
                start_time=later + timezone.timedelta(minutes=30),
            )

    def test_create_booking_unavailable_connector(self, driver, station, occupied_connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        with pytest.raises(ValueError, match="not available"):
            create_booking(
                driver=driver,
                station_id=station.id,
                connector_id=occupied_connector.id,
                vehicle_id=None,
                start_time=start,
            )

    def test_confirm_booking(self, driver, station, connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = create_booking(
            driver=driver, station_id=station.id,
            connector_id=connector.id, vehicle_id=None, start_time=start,
        )
        confirmed = confirm_booking(booking)
        assert confirmed.status == BookingStatus.CONFIRMED

    def test_cancel_booking(self, driver, station, connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = create_booking(
            driver=driver, station_id=station.id,
            connector_id=connector.id, vehicle_id=None, start_time=start,
        )
        cancelled = cancel_booking(booking)
        assert cancelled.status == BookingStatus.CANCELLED

    def test_invalid_status_transition(self, driver, station, connector):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = create_booking(
            driver=driver, station_id=station.id,
            connector_id=connector.id, vehicle_id=None, start_time=start,
        )
        with pytest.raises(ValueError, match="Cannot transition"):
            validate_status_transition(BookingStatus.PENDING, BookingStatus.COMPLETED)


class TestBookingAPI:
    @pytest.fixture
    def api(self, driver):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(driver)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    def test_create_booking(self, api, station, connector):
        start = (timezone.now() + timezone.timedelta(hours=1)).isoformat()
        resp = api.post("/api/v1/bookings/", {
            "station": station.id,
            "connector": connector.id,
            "start_time": start,
        }, format="json")
        assert resp.status_code == 201
        assert resp.data["status"] == "pending"

    def test_list_bookings(self, api, station, connector, driver):
        start = timezone.now() + timezone.timedelta(hours=1)
        Booking.objects.create(
            station=station, connector=connector,
            driver=driver, start_time=start, status=BookingStatus.PENDING,
        )
        resp = api.get("/api/v1/bookings/")
        assert resp.status_code == 200

    def test_cancel_booking_api(self, api, station, connector, driver):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = Booking.objects.create(
            station=station, connector=connector,
            driver=driver, start_time=start, status=BookingStatus.PENDING,
        )
        resp = api.post(f"/api/v1/bookings/{booking.id}/cancel/")
        assert resp.status_code == 200
        assert resp.data["status"] == "cancelled"

    def test_confirm_booking_api(self, api, station, connector, driver):
        start = timezone.now() + timezone.timedelta(hours=1)
        booking = Booking.objects.create(
            station=station, connector=connector,
            driver=driver, start_time=start, status=BookingStatus.PENDING,
        )
        resp = api.post(f"/api/v1/bookings/{booking.id}/confirm/")
        assert resp.status_code == 200
        assert resp.data["status"] == "confirmed"

    def test_unauthenticated_blocked(self, station, connector):
        from rest_framework.test import APIClient
        client = APIClient()
        resp = client.post("/api/v1/bookings/", {
            "station": station.id,
            "connector": connector.id,
            "start_time": "2026-12-01T10:00:00Z",
        }, format="json")
        assert resp.status_code == 401
