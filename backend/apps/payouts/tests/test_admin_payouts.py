import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payouts.models import Payout, PayoutStatus

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="payoutowner@example.com", password="testpass123", role="station_owner"
    )


@pytest.fixture
def requested_payout(owner):
    return Payout.objects.create(
        owner=owner, amount="75.00", status=PayoutStatus.REQUESTED
    )


def _admin_api(admin_user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(admin_user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


class TestAdminPayoutActions:
    def test_approve_requested_payout(self, admin_client, requested_payout):
        resp = admin_client.post(f"/api/v1/payouts/admin/{requested_payout.id}/approve/")
        assert resp.status_code == 200
        requested_payout.refresh_from_db()
        assert requested_payout.status == PayoutStatus.COMPLETED
        assert requested_payout.processed_at is not None

    def test_cannot_approve_twice(self, admin_client, requested_payout):
        requested_payout.status = PayoutStatus.COMPLETED
        requested_payout.processed_at = timezone.now()
        requested_payout.save(update_fields=["status", "processed_at"])
        resp = admin_client.post(f"/api/v1/payouts/admin/{requested_payout.id}/approve/")
        assert resp.status_code == 400

    def test_reject_requested_payout(self, admin_client, requested_payout):
        resp = admin_client.post(
            f"/api/v1/payouts/admin/{requested_payout.id}/reject/",
            {"reason": "Bank details invalid"},
            format="json",
        )
        assert resp.status_code == 200
        requested_payout.refresh_from_db()
        assert requested_payout.status == PayoutStatus.FAILED
        assert requested_payout.notes == "Bank details invalid"

    def test_customer_blocked_from_admin_payouts(self, api_client):
        resp = api_client.get("/api/v1/payouts/admin/")
        assert resp.status_code == 401
