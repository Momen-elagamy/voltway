import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.charging.models import ChargingSession
from apps.disputes.models import Dispute
from apps.payments.models import Payment
from apps.stations.models import Connector, Station, StationStatus

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def alice(db):
    return User.objects.create_user(email="alice@example.com", password="testpass123")


@pytest.fixture
def bob(db):
    return User.objects.create_user(email="bob@example.com", password="testpass123")


@pytest.fixture
def station_owner(db):
    return User.objects.create_user(
        email="downer@example.com", password="testpass123", role="station_owner"
    )


@pytest.fixture
def bob_payment(bob):
    return Payment.objects.create(user=bob, amount="50.00")


def _api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


class TestDisputeOwnership:
    def test_cannot_dispute_foreign_payment(self, alice, bob, bob_payment):
        resp = _api(alice).post("/api/v1/disputes/my/", {
            "dispute_type": "payment",
            "subject": "Sneaky",
            "description": "Trying to reference another user's payment",
            "payment": bob_payment.id,
        }, format="json")
        assert resp.status_code == 400
        assert not Dispute.objects.filter(user=alice).exists()

    def test_cannot_dispute_foreign_session(self, alice, bob, station_owner):
        station = Station.objects.create(
            owner=station_owner, name="S", address="A", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        connector = Connector.objects.create(
            station=station, connector_type="ccs", power_kw=50,
            price_per_kwh="0.25",
        )
        foreign_session = ChargingSession.objects.create(
            station=station, connector=connector, driver=bob,
            start_time="2026-01-01T10:00:00Z", status="in_progress",
        )
        resp = _api(alice).post("/api/v1/disputes/my/", {
            "dispute_type": "charging",
            "subject": "Sneaky session",
            "description": "Not my session",
            "charging_session": foreign_session.id,
        }, format="json")
        assert resp.status_code == 400

    def test_own_payment_link_ok(self, bob, bob_payment):
        resp = _api(bob).post("/api/v1/disputes/my/", {
            "dispute_type": "payment",
            "subject": "Legit",
            "description": "My own payment",
            "payment": bob_payment.id,
        }, format="json")
        assert resp.status_code == 201
