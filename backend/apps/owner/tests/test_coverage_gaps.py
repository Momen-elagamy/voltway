import pytest
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.owner.consumers import LiveOperationsConsumer

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def station(db):
    from decimal import Decimal

    from apps.stations.models import Station, StationStatus

    owner = User.objects.create_user(
        email="coverowner@example.com", password="testpass123", role="station_owner"
    )
    return Station.objects.create(
        owner=owner,
        name="Coverage Station",
        address="1 Cover Way",
        city="Austin",
        latitude=30.2672,
        longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def customer(db):
    return User.objects.create_user(email="covercustomer@example.com", password="testpass123")


@pytest.fixture
def owner_a_client(station):
    """Client authenticated as the coverage station's owner."""
    owner = station.owner
    client = APIClient()
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    refresh = RefreshToken.for_user(owner)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


def _api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


@pytest.fixture
def admin(db):
    return User.objects.create_superuser(email="coveradmin@example.com", password="testpass123")


class TestAdminConnectorsEndpoint:
    def test_admin_can_list_connectors(self, admin_client, station):
        resp = admin_client.get("/api/v1/stations/admin/connectors/")
        assert resp.status_code == 200

    def test_customer_blocked(self, auth_client):
        resp = auth_client.get("/api/v1/stations/admin/connectors/")
        assert resp.status_code == 403


class TestAuditLogsEndpoint:
    def test_admin_can_list_audit_logs(self, admin_client, admin):
        from apps.accounts.models import AuditLog

        AuditLog.objects.create(actor=admin, action="test.action", target_type="test")
        resp = admin_client.get("/api/v1/auth/admin/audit-logs/")
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body, list) and len(body) == 1

    def test_action_filter(self, admin_client, admin):
        from apps.accounts.models import AuditLog

        AuditLog.objects.create(actor=admin, action="a.one", target_type="t")
        AuditLog.objects.create(actor=admin, action="a.two", target_type="t")
        resp = admin_client.get("/api/v1/auth/admin/audit-logs/?action=a.one")
        assert resp.status_code == 200
        assert all(entry["action"] == "a.one" for entry in resp.json())

    def test_limit_is_capped(self, admin_client, admin):
        from apps.accounts.models import AuditLog

        for i in range(7):
            AuditLog.objects.create(actor=admin, action="bulk", target_type="t")
        resp = admin_client.get("/api/v1/auth/admin/audit-logs/?limit=3")
        assert len(resp.json()) == 3

    def test_customer_blocked(self, auth_client):
        resp = auth_client.get("/api/v1/auth/admin/audit-logs/")
        assert resp.status_code == 403


class TestCalculatePriceEndpoint:
    def _post(self, client, payload):
        return client.post(
            "/api/v1/pricing/calculate/",
            payload,
            format="json",
        )

    def test_calculate_with_energy_and_duration(self, auth_client, station):
        from apps.stations.models import Connector

        Connector.objects.create(
            station=station, connector_type="ccs", power_kw=150,
            price_per_kwh="0.30",
        )
        resp = self._post(auth_client, {
            "station_id": station.id,
            "energy_kwh": "10",
            "duration_minutes": 30,
        })
        assert resp.status_code == 200
        body = resp.json()
        assert "total" in body and float(body["total"]) > 0


class TestStaffPermissionsValidation:
    def test_invalid_permission_rejected(self, owner_a_client, station, customer):
        resp = owner_a_client.post("/api/v1/owner/staff/", {
            "station": station.id,
            "user": customer.id,
            "role": "Operator",
            "permissions": ["not_a_real_permission"],
        }, format="json")
        assert resp.status_code == 400

    def test_valid_permissions_accepted(self, owner_a_client, station, customer):
        resp = owner_a_client.post("/api/v1/owner/staff/", {
            "station": station.id,
            "user": customer.id,
            "role": "Operator",
            "permissions": ["view_station", "manage_chargers"],
        }, format="json")
        assert resp.status_code == 201


class TestLiveOperationsConsumer:
    async def _connect(self, user):
        communicator = WebsocketCommunicator(
            LiveOperationsConsumer.as_asgi(),
            "/ws/owner/live/",
        )
        communicator.scope["user"] = user
        connected, _ = await communicator.connect()
        return communicator, connected

    @pytest.mark.django_db(transaction=True)
    async def test_owner_connects_and_receives_events(self, station):
        owner = station.owner
        communicator, connected = await self._connect(owner)
        try:
            assert connected
            welcome = await communicator.receive_json_from()
            assert welcome["type"] == "connected"
            assert station.id in welcome["stations"]

            from channels.layers import get_channel_layer

            layer = get_channel_layer()
            await layer.group_send(
                f"owner_{station.id}_live",
                {"type": "booking.created", "booking_id": 42, "station_id": station.id},
            )
            event = await communicator.receive_json_from(timeout=5)
            assert event["type"] == "booking.created"
            assert event["booking_id"] == 42
        finally:
            await communicator.disconnect()

    @pytest.mark.django_db(transaction=True)
    async def test_anonymous_is_rejected(self, db):
        from django.contrib.auth.models import AnonymousUser

        communicator = WebsocketCommunicator(LiveOperationsConsumer.as_asgi(), "/ws/owner/live/")
        communicator.scope["user"] = AnonymousUser()
        connected, _ = await communicator.connect()
        assert not connected

    @pytest.mark.django_db(transaction=True)
    async def test_customer_is_rejected(self, customer):
        communicator, connected = await self._connect(customer)
        assert not connected
