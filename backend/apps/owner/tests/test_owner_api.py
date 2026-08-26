import json
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.bookings.models import Booking, BookingStatus
from apps.charging.models import ChargingSession, SessionStatus
from apps.maintenance.models import MaintenanceEvent, MaintenanceTicket
from apps.payments.models import Payment, PaymentStatus
from apps.payouts.models import Payout, PayoutStatus
from apps.pricing.models import OperatingHours, PricingRule
from apps.reviews.models import Review
from apps.staff.models import StationStaff
from apps.stations.models import Connector, ConnectorStatus, Station, StationStatus

User = get_user_model()


@pytest.fixture
def owner_a(db):
    return User.objects.create_user(
        email="ownera@example.com", password="pass1234", role="station_owner",
        first_name="Owner", last_name="A",
    )


@pytest.fixture
def owner_b(db):
    return User.objects.create_user(
        email="ownerb@example.com", password="pass1234", role="station_owner",
        first_name="Owner", last_name="B",
    )


@pytest.fixture
def customer(db):
    return User.objects.create_user(
        email="customer@example.com", password="pass1234",
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(
        email="owneradmin@example.com", password="pass1234",
    )


def _make_client(owner):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
    client = APIClient()
    refresh = RefreshToken.for_user(owner)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


@pytest.fixture
def owner_a_client(owner_a):
    return _make_client(owner_a)


@pytest.fixture
def owner_b_client(owner_b):
    return _make_client(owner_b)


@pytest.fixture
def customer_client(customer):
    return _make_client(customer)


@pytest.fixture
def admin_client(admin_user):
    return _make_client(admin_user)


@pytest.fixture
def station_a(owner_a):
    return Station.objects.create(
        owner=owner_a, name="Station A", address="123 Main St",
        city="Austin", latitude=30.2672, longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def station_b(owner_b):
    return Station.objects.create(
        owner=owner_b, name="Station B", address="456 Oak Ave",
        city="Dallas", latitude=32.7767, longitude=-96.7970,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def connector_a1(station_a):
    return Connector.objects.create(
        station=station_a, connector_type="ccs", power_kw=150,
        price_per_kwh=Decimal("0.2500"), status=ConnectorStatus.AVAILABLE,
    )


@pytest.fixture
def connector_a2(station_a):
    return Connector.objects.create(
        station=station_a, connector_type="type2", power_kw=22,
        price_per_kwh=Decimal("0.1500"), status=ConnectorStatus.OCCUPIED,
    )


@pytest.fixture
def connector_b1(station_b):
    return Connector.objects.create(
        station=station_b, connector_type="ccs", power_kw=50,
        price_per_kwh=Decimal("0.2000"), status=ConnectorStatus.AVAILABLE,
    )


@pytest.fixture
def session_a(station_a, connector_a1, customer):
    from django.utils import timezone
    return ChargingSession.objects.create(
        station=station_a, connector=connector_a1, driver=customer,
        status=SessionStatus.COMPLETED,
        start_time=timezone.now() - timezone.timedelta(hours=2),
        end_time=timezone.now() - timezone.timedelta(hours=1),
        energy_delivered_kwh=Decimal("30.00"),
        total_cost=Decimal("7.50"),
    )


# ===== Owner Authorization Tests =====

class TestOwnerAuthorization:
    def test_customer_cannot_access_owner_dashboard(self, customer_client):
        resp = customer_client.get("/api/v1/owner/dashboard/")
        assert resp.status_code in (status.HTTP_403_FORBIDDEN, status.HTTP_401_UNAUTHORIZED)

    def test_admin_cannot_access_owner_dashboard(self, admin_client):
        resp = admin_client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_unauthenticated_cannot_access_owner_dashboard(self, client):
        resp = client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED

    def test_owner_can_access_dashboard(self, owner_a_client, station_a, connector_a1, session_a):
        resp = owner_a_client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_200_OK
        assert "total_stations" in resp.data
        assert "total_revenue" in resp.data


# ===== Owner Data Isolation Tests =====

class TestOwnerDataIsolation:
    def test_owner_a_cannot_see_owner_b_station(self, owner_a_client, station_b):
        resp = owner_a_client.get(f"/api/v1/owner/stations/{station_b.id}/")
        assert resp.status_code == status.HTTP_404_NOT_FOUND

    def test_owner_a_cannot_see_owner_b_charger(self, owner_a_client, connector_b1):
        resp = owner_a_client.get(f"/api/v1/owner/chargers/{connector_b1.id}/")
        assert resp.status_code == status.HTTP_404_NOT_FOUND

    def test_owner_a_sees_only_own_stations(self, owner_a_client, station_a, station_b):
        resp = owner_a_client.get("/api/v1/owner/stations/")
        assert resp.status_code == status.HTTP_200_OK
        ids = [s["id"] for s in resp.data["results"]]
        assert station_a.id in ids
        assert station_b.id not in ids

    def test_owner_a_sees_only_own_connectors(self, owner_a_client, connector_a1, connector_b1):
        resp = owner_a_client.get("/api/v1/owner/chargers/")
        assert resp.status_code == status.HTTP_200_OK
        ids = [c["id"] for c in resp.data["results"]]
        assert connector_a1.id in ids
        assert connector_b1.id not in ids


# ===== Dashboard Aggregation Tests =====

class TestDashboardAggregation:
    def test_dashboard_shows_correct_station_count(self, owner_a_client, station_a, station_b):
        resp = owner_a_client.get("/api/v1/owner/dashboard/")
        assert resp.data["total_stations"] == 1

    def test_dashboard_shows_correct_session_count(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/dashboard/")
        assert resp.data["total_sessions"] == 1

    def test_dashboard_shows_correct_revenue(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/dashboard/")
        assert Decimal(resp.data["total_revenue"]) == Decimal("7.50")

    def test_dashboard_shows_correct_charger_counts(self, owner_a_client, connector_a1, connector_a2):
        resp = owner_a_client.get("/api/v1/owner/dashboard/")
        assert resp.data["total_connectors"] == 2
        assert resp.data["active_connectors"] == 2
        assert resp.data["charging_connectors"] == 1


# ===== Station Management Tests =====

class TestOwnerStationManagement:
    def test_owner_can_list_own_stations(self, owner_a_client, station_a):
        resp = owner_a_client.get("/api/v1/owner/stations/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1

    def test_owner_can_create_station(self, owner_a_client):
        resp = owner_a_client.post("/api/v1/owner/stations/", {
            "name": "New Station", "address": "789 Elm St",
            "city": "Houston", "latitude": 29.7604, "longitude": -95.3698,
            "status": "active",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        assert resp.data["name"] == "New Station"

    def test_owner_can_update_own_station(self, owner_a_client, station_a):
        resp = owner_a_client.patch(f"/api/v1/owner/stations/{station_a.id}/", {
            "name": "Updated Station A",
        }, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["name"] == "Updated Station A"

    def test_owner_cannot_update_other_station(self, owner_a_client, station_b):
        resp = owner_a_client.patch(f"/api/v1/owner/stations/{station_b.id}/", {
            "name": "Hacked",
        }, format="json")
        assert resp.status_code == status.HTTP_404_NOT_FOUND


# ===== Charger Management Tests =====

class TestOwnerChargerManagement:
    def test_owner_can_list_own_chargers(self, owner_a_client, connector_a1):
        resp = owner_a_client.get("/api/v1/owner/chargers/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1

    def test_owner_can_create_charger_on_own_station(self, owner_a_client, station_a):
        resp = owner_a_client.post("/api/v1/owner/chargers/", {
            "station": station_a.id,
            "connector_type": "chademo",
            "power_kw": "100",
            "price_per_kwh": "0.3000",
            "status": "available",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED

    def test_charger_status_summary(self, owner_a_client, connector_a1, connector_a2):
        resp = owner_a_client.get("/api/v1/owner/chargers/status-summary/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["available"] == 1
        assert resp.data["charging"] == 1


# ===== Booking Tests =====

class TestOwnerBookingManagement:
    def test_owner_sees_only_own_bookings(self, owner_a_client, station_a, connector_a1, customer):
        from django.utils import timezone
        booking = Booking.objects.create(
            station=station_a, connector=connector_a1, driver=customer,
            start_time=timezone.now(), status=BookingStatus.PENDING,
        )
        resp = owner_a_client.get("/api/v1/owner/bookings/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1
        assert resp.data["results"][0]["id"] == booking.id

    def test_owner_can_confirm_booking(self, owner_a_client, station_a, connector_a1, customer):
        from django.utils import timezone
        booking = Booking.objects.create(
            station=station_a, connector=connector_a1, driver=customer,
            start_time=timezone.now(), status=BookingStatus.PENDING,
        )
        resp = owner_a_client.post(f"/api/v1/owner/bookings/{booking.id}/confirm/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == BookingStatus.CONFIRMED

    def test_owner_can_cancel_booking(self, owner_a_client, station_a, connector_a1, customer):
        from django.utils import timezone
        booking = Booking.objects.create(
            station=station_a, connector=connector_a1, driver=customer,
            start_time=timezone.now(), status=BookingStatus.CONFIRMED,
        )
        resp = owner_a_client.post(f"/api/v1/owner/bookings/{booking.id}/cancel/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == BookingStatus.CANCELLED


# ===== Revenue Tests =====

class TestOwnerRevenue:
    def test_revenue_summary(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/revenue/summary/")
        assert resp.status_code == status.HTTP_200_OK
        assert "total_revenue" in resp.data
        assert "platform_fees" in resp.data
        assert "net_revenue" in resp.data

    def test_revenue_chart(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/revenue/chart/")
        assert resp.status_code == status.HTTP_200_OK
        assert isinstance(resp.data, list)

    def test_revenue_by_station(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/revenue/by-station/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data) >= 1


# ===== Payout Tests =====

class TestOwnerPayout:
    def test_payout_balance(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/payouts/balance/")
        assert resp.status_code == status.HTTP_200_OK
        assert "available_balance" in resp.data

    def test_request_payout_within_balance(self, owner_a_client, session_a):
        resp = owner_a_client.post("/api/v1/owner/payouts/request/", {
            "amount": "5.00",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        assert resp.data["status"] == PayoutStatus.REQUESTED

    def test_request_payout_exceeds_balance(self, owner_a_client, session_a):
        resp = owner_a_client.post("/api/v1/owner/payouts/request/", {
            "amount": "100.00",
        }, format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_cancel_payout(self, owner_a_client, session_a):
        resp = owner_a_client.post("/api/v1/owner/payouts/request/", {
            "amount": "5.00",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        payout_id = resp.data["id"]
        resp2 = owner_a_client.post(f"/api/v1/owner/payouts/{payout_id}/cancel/")
        assert resp2.status_code == status.HTTP_200_OK
        assert resp2.data["status"] == PayoutStatus.CANCELLED


# ===== Pricing Tests =====

class TestOwnerPricing:
    def test_owner_can_create_pricing_rule(self, owner_a_client, station_a):
        resp = owner_a_client.post("/api/v1/owner/pricing/", {
            "station": station_a.id,
            "name": "Normal Rate",
            "pricing_type": "base",
            "price_per_kwh": "0.2000",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED

    def test_owner_can_list_pricing_rules(self, owner_a_client, station_a):
        PricingRule.objects.create(
            station=station_a, name="Base", pricing_type="base",
            price_per_kwh=Decimal("0.2000"),
        )
        resp = owner_a_client.get("/api/v1/owner/pricing/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1


# ===== Schedule Tests =====

class TestOwnerSchedule:
    def test_owner_can_create_schedule(self, owner_a_client, station_a):
        resp = owner_a_client.post("/api/v1/owner/schedule/", {
            "station": station_a.id,
            "day_of_week": "monday",
            "open_time": "08:00",
            "close_time": "22:00",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED

    def test_bulk_schedule_update(self, owner_a_client, station_a):
        resp = owner_a_client.post("/api/v1/owner/schedule/bulk/", {
            "station_id": station_a.id,
            "schedule": [
                {"day_of_week": "monday", "open_time": "08:00", "close_time": "22:00"},
                {"day_of_week": "tuesday", "open_time": "08:00", "close_time": "22:00"},
            ],
        }, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data) == 2


# ===== Maintenance Tests =====

class TestOwnerMaintenance:
    def test_owner_can_create_ticket(self, owner_a_client, station_a, connector_a1):
        resp = owner_a_client.post("/api/v1/owner/maintenance/", {
            "station": station_a.id,
            "connector": connector_a1.id,
            "title": "Connector failure",
            "priority": "high",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED

    def test_owner_can_resolve_ticket(self, owner_a_client, station_a, connector_a1):
        ticket = MaintenanceTicket.objects.create(
            station=station_a, connector=connector_a1,
            title="Issue", status="open", priority="medium",
        )
        resp = owner_a_client.patch(f"/api/v1/owner/maintenance/{ticket.id}/resolve/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == "resolved"

    def test_owner_cannot_see_other_tickets(self, owner_a_client, station_b, connector_b1):
        ticket = MaintenanceTicket.objects.create(
            station=station_b, connector=connector_b1,
            title="Other issue", status="open", priority="low",
        )
        resp = owner_a_client.get(f"/api/v1/owner/maintenance/{ticket.id}/")
        assert resp.status_code == status.HTTP_404_NOT_FOUND


# ===== Staff Tests =====

class TestOwnerStaff:
    def test_owner_can_add_staff(self, owner_a_client, station_a, customer):
        resp = owner_a_client.post("/api/v1/owner/staff/", {
            "station": station_a.id,
            "user": customer.id,
            "role": "Operator",
            "permissions": ["view_station", "manage_chargers"],
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED

    def test_owner_can_list_staff(self, owner_a_client, station_a, customer):
        StationStaff.objects.create(
            station=station_a, user=customer, role="Operator",
            permissions=["view_station"],
        )
        resp = owner_a_client.get("/api/v1/owner/staff/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1


# ===== Review Tests =====

class TestOwnerReview:
    def test_owner_can_see_reviews(self, owner_a_client, station_a, customer, session_a):
        Review.objects.create(
            station=station_a, driver=customer, rating=5,
            comment="Great station!",
        )
        resp = owner_a_client.get("/api/v1/owner/reviews/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1

    def test_owner_can_respond_to_review(self, owner_a_client, station_a, customer):
        review = Review.objects.create(
            station=station_a, driver=customer, rating=4, comment="Good",
        )
        resp = owner_a_client.post(f"/api/v1/owner/reviews/{review.id}/respond/", {
            "response": "Thank you for your feedback!",
        }, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["owner_response"] == "Thank you for your feedback!"

    def test_rating_stats(self, owner_a_client, station_a, customer):
        Review.objects.create(station=station_a, driver=customer, rating=5)
        resp = owner_a_client.get("/api/v1/owner/reviews/stats/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["total_reviews"] == 1
        assert resp.data["average_rating"] == 5.0


# ===== Reports Tests =====

class TestOwnerReports:
    def test_revenue_report(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/reports/?type=revenue")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["report_type"] == "revenue"

    def test_utilization_report(self, owner_a_client, connector_a1):
        resp = owner_a_client.get("/api/v1/owner/reports/?type=utilization")
        assert resp.status_code == status.HTTP_200_OK
        assert "total_connectors" in resp.data

    def test_maintenance_report(self, owner_a_client, station_a, connector_a1):
        MaintenanceTicket.objects.create(
            station=station_a, connector=connector_a1,
            title="Issue", status="open",
        )
        resp = owner_a_client.get("/api/v1/owner/reports/?type=maintenance")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["total_tickets"] == 1


# ===== Session Filtering Tests =====

class TestOwnerSessionFiltering:
    def test_owner_sees_only_own_sessions(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/sessions/")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1

    def test_session_status_filter(self, owner_a_client, session_a):
        resp = owner_a_client.get("/api/v1/owner/sessions/?status=completed")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 1

        resp = owner_a_client.get("/api/v1/owner/sessions/?status=failed")
        assert resp.status_code == status.HTTP_200_OK
        assert len(resp.data["results"]) == 0
