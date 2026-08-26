import pytest

from apps.bookings.models import Booking
from apps.charging.models import ChargingSession
from apps.maintenance.models import MaintenanceTicket
from apps.payments.models import Payment
from apps.stations.models import Connector, Station

pytestmark = pytest.mark.django_db


@pytest.fixture
def network(station_owner):
    """One healthy station + one fully-offline station."""
    good = Station.objects.create(
        owner=station_owner,
        name="Ops Good",
        address="1 Good St",
        city="Goodcity",
        latitude="40.000000",
        longitude="-74.000000",
        status="active",
    )
    Connector.objects.create(
        station=good, connector_type="CCS", power_kw=150,
        price_per_kwh=0.3, status="available",
    )
    Connector.objects.create(
        station=good, connector_type="Type2", power_kw=22,
        price_per_kwh=0.2, status="occupied",
    )

    bad = Station.objects.create(
        owner=station_owner,
        name="Ops Dead",
        address="9 Bad St",
        city="Badtown",
        latitude="41.000000",
        longitude="-75.000000",
        status="active",
    )
    Connector.objects.create(
        station=bad, connector_type="CCS", power_kw=150,
        price_per_kwh=0.3, status="offline",
    )
    return good, bad


class TestOperationsPermissions:
    def test_requires_authentication(self, api_client):
        assert api_client.get("/api/v1/admin/operations/overview/").status_code == 401

    def test_customer_forbidden(self, auth_client, db):
        assert auth_client.get("/api/v1/admin/operations/overview/").status_code == 403

    def test_owner_forbidden(self, station_owner_client, db):
        assert station_owner_client.get("/api/v1/admin/operations/overview/").status_code == 403

    def test_admin_allowed(self, admin_client, network):
        resp = admin_client.get("/api/v1/admin/operations/overview/")
        assert resp.status_code == 200


class TestOperationsData:
    def test_counts_reflect_reality(self, admin_client, network):
        good, bad = network
        data = admin_client.get("/api/v1/admin/operations/overview/").json()

        assert data["chargers"]["total"] == 3
        assert data["chargers"]["available"] == 1
        assert data["chargers"]["charging"] == 1
        assert data["chargers"]["offline"] == 1
        # health: 2 online of 3
        assert data["network_health"] == 67

        # The fully-offline station must raise an alert.
        kinds = {(a["kind"], a["title"]) for a in data["alerts"]}
        assert any(kind == "network" and "Ops Dead" in title for kind, title in kinds)

    def test_network_rows(self, admin_client, network):
        rows = admin_client.get("/api/v1/admin/operations/network/").json()["stations"]
        by_name = {r["name"]: r for r in rows}
        assert by_name["Ops Good"]["health"] == 100
        assert by_name["Ops Good"]["available"] == 1
        assert by_name["Ops Dead"]["health"] == 0

    def test_reconciliation_totals(self, admin_client, user, station_owner, network):
        from decimal import Decimal

        Payment.objects.create(
            user=user,
            amount=Decimal("10.00"),
            platform_fee=Decimal("1.00"),
            owner_payout=Decimal("9.00"),
            status="completed",
        )
        Payment.objects.create(user=user, amount=Decimal("5.00"), status="failed")

        data = admin_client.get("/api/v1/admin/operations/reconciliation/").json()
        assert data["payments"]["gross_volume"] == "10.00"
        assert data["payments"]["platform_fees"] == "1.00"
        assert data["payments"]["failed_count"] == 1
        assert data["payouts"]["outstanding_owner_balance"] == "9.00"

    def test_analytics(self, admin_client, network):
        data = admin_client.get("/api/v1/admin/operations/analytics/").json()
        assert data["users"]["total"] >= 1
        assert "utilization_percent" in data
