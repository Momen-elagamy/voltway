import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.disputes.models import Dispute, DisputeStatus, DisputeType

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="disputer@example.com", password="testpass123",
    )


@pytest.fixture
def admin(db):
    return User.objects.create_superuser(
        email="admin@example.com", password="testpass123",
    )


class TestDisputeAPI:
    @pytest.fixture
    def api(self, user):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(user)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    @pytest.fixture
    def admin_api(self, admin):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(admin)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    def test_create_dispute(self, api):
        resp = api.post("/api/v1/disputes/my/", {
            "dispute_type": "payment",
            "subject": "Wrong charge",
            "description": "I was charged twice",
        }, format="json")
        assert resp.status_code == 201
        assert resp.data["status"] == "open"

    def test_list_own_disputes(self, api, user):
        Dispute.objects.create(
            user=user, dispute_type="payment",
            subject="Test", description="Test desc",
        )
        resp = api.get("/api/v1/disputes/my/")
        assert resp.status_code == 200

    def test_admin_list_disputes(self, admin_api, user):
        Dispute.objects.create(
            user=user, dispute_type="charging",
            subject="Charging issue", description="Didn't charge",
        )
        resp = admin_api.get("/api/v1/disputes/admin/")
        assert resp.status_code == 200

    def test_admin_resolve_dispute(self, admin_api, user):
        dispute = Dispute.objects.create(
            user=user, dispute_type="payment",
            subject="Test", description="Test desc",
        )
        resp = admin_api.patch(
            f"/api/v1/disputes/admin/{dispute.id}/resolve/",
            {"resolution": "Refunded", "refund_amount": "25.00"},
            format="json",
        )
        assert resp.status_code == 200
        assert resp.data["status"] == "resolved"

    def test_admin_reject_dispute(self, admin_api, user):
        dispute = Dispute.objects.create(
            user=user, dispute_type="payment",
            subject="Test", description="Test desc",
        )
        resp = admin_api.patch(
            f"/api/v1/disputes/admin/{dispute.id}/reject/",
            {"reason": "Not valid"},
            format="json",
        )
        assert resp.status_code == 200
        assert resp.data["status"] == "rejected"

    def test_customer_cannot_admin_list(self, api, user):
        resp = api.get("/api/v1/disputes/admin/")
        assert resp.status_code == 403
