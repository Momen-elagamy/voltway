import threading
from decimal import Decimal

import pytest
from django.db import connection
from django.utils import timezone

from apps.bookings.models import Booking, BookingStatus
from apps.bookings.services import create_booking, expire_stale_bookings
from apps.notifications.models import Notification
from apps.stations.models import Connector, ConnectorStatus, Station, StationStatus

pytestmark = pytest.mark.django_db


def _make_station_and_connector(owner_email="owner@example.com"):
    from django.contrib.auth import get_user_model

    User = get_user_model()
    owner = User.objects.create_user(
        email=owner_email, password="testpass123", role="station_owner"
    )
    station = Station.objects.create(
        owner=owner,
        name="Concurrency Station",
        address="1 Test Way",
        city="Austin",
        latitude=30.2672,
        longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )
    connector = Connector.objects.create(
        station=station,
        connector_type="ccs",
        power_kw=150,
        price_per_kwh=Decimal("0.2500"),
        status=ConnectorStatus.AVAILABLE,
    )
    return station, connector


class TestBookingValidation:
    def test_reject_past_start_time(self):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        driver = User.objects.create_user(email="past@example.com", password="testpass123")
        station, connector = _make_station_and_connector("owner-past@example.com")

        with pytest.raises(ValueError, match="past"):
            create_booking(
                driver=driver,
                station_id=station.id,
                connector_id=connector.id,
                vehicle_id=None,
                start_time=timezone.now() - timezone.timedelta(hours=2),
            )

    def test_reject_too_far_future_start_time(self):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        driver = User.objects.create_user(email="future@example.com", password="testpass123")
        station, connector = _make_station_and_connector("owner-future@example.com")

        with pytest.raises(ValueError, match="days ahead"):
            create_booking(
                driver=driver,
                station_id=station.id,
                connector_id=connector.id,
                vehicle_id=None,
                start_time=timezone.now() + timezone.timedelta(days=45),
            )


class TestBookingConcurrency:
    @pytest.mark.django_db(transaction=True)
    def test_concurrent_creates_allow_only_one(self):
        """Two simultaneous bookings for the same connector: exactly one wins."""
        from django.contrib.auth import get_user_model

        User = get_user_model()
        driver_a = User.objects.create_user(email="ca@example.com", password="testpass123")
        driver_b = User.objects.create_user(email="cb@example.com", password="testpass123")
        station, connector = _make_station_and_connector("owner-conc@example.com")
        start = timezone.now() + timezone.timedelta(hours=3)

        results = []

        def _attempt(driver):
            try:
                create_booking(
                    driver=driver,
                    station_id=station.id,
                    connector_id=connector.id,
                    vehicle_id=None,
                    start_time=start,
                )
                results.append("ok")
            except ValueError:
                results.append("conflict")
            finally:
                connection.close()

        threads = [
            threading.Thread(target=_attempt, args=(driver_a,)),
            threading.Thread(target=_attempt, args=(driver_b,)),
        ]
        for t in threads:
            t.start()
        for t in threads:
            t.join(30)

        assert sorted(results) == ["conflict", "ok"]
        assert Booking.objects.filter(connector=connector).count() == 1


class TestExpiryTask:
    def test_stale_pending_cancelled_and_confirmed_marked_no_show(self):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        driver = User.objects.create_user(email="stale@example.com", password="testpass123")
        station, connector = _make_station_and_connector("owner-stale@example.com")

        old_pending = Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=timezone.now() - timezone.timedelta(hours=5),
            status=BookingStatus.PENDING,
        )
        other = Connector.objects.create(
            station=station, connector_type="type2", power_kw=22,
            price_per_kwh=Decimal("0.1500"),
            status=ConnectorStatus.AVAILABLE,
        )
        old_confirmed = Booking.objects.create(
            station=station, connector=other, driver=driver,
            start_time=timezone.now() - timezone.timedelta(hours=5),
            status=BookingStatus.CONFIRMED,
        )

        cancelled, no_shows = expire_stale_bookings()

        assert cancelled == 1
        assert no_shows == 1
        old_pending.refresh_from_db()
        old_confirmed.refresh_from_db()
        assert old_pending.status == BookingStatus.CANCELLED
        assert old_confirmed.status == BookingStatus.NO_SHOW
        # Fresh future bookings are untouched.
        fresh = Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=timezone.now() + timezone.timedelta(hours=1),
            status=BookingStatus.PENDING,
        )
        cancelled2, no_shows2 = expire_stale_bookings()
        assert (cancelled2, no_shows2) == (0, 0)
        fresh.refresh_from_db()
        assert fresh.status == BookingStatus.PENDING

    def test_expiry_notifies_driver(self):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        driver = User.objects.create_user(email="notified@example.com", password="testpass123")
        station, connector = _make_station_and_connector("owner-notif@example.com")
        booking = Booking.objects.create(
            station=station, connector=connector, driver=driver,
            start_time=timezone.now() - timezone.timedelta(hours=5),
            status=BookingStatus.PENDING,
        )

        expire_stale_bookings()

        booking.refresh_from_db()
        assert booking.status == BookingStatus.CANCELLED
        assert Notification.objects.filter(recipient=driver).exists()
