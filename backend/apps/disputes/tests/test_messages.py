import pytest

from apps.disputes.models import Dispute, DisputeMessage

pytestmark = pytest.mark.django_db


@pytest.fixture
def dispute(user, db):
    return Dispute.objects.create(
        user=user,
        dispute_type="payment",
        subject="Charged twice",
        description="I was billed two times for one session.",
    )


class TestDisputeMessages:
    def test_customer_posts_message_to_own_dispute(self, auth_client, dispute):
        resp = auth_client.post(
            f"/api/v1/disputes/my/{dispute.id}/messages/",
            {"body": "Any update on this?"},
            format="json",
        )
        assert resp.status_code == 201
        assert resp.data["is_staff"] is False

    def test_cannot_post_to_anothers_dispute(self, auth_client, station_owner):
        """IDOR check: another customer's ticket must 404."""
        from rest_framework.test import APIClient
        from django.contrib.auth import get_user_model

        User = get_user_model()
        other = User.objects.create_user(email="victim@example.com", password="testpass123")
        foreign = Dispute.objects.create(
            user=other,
            dispute_type="other",
            subject="Not yours",
            description="Private",
        )

        login = APIClient().post(
            "/api/v1/auth/login/",
            {"email": "test@example.com", "password": "testpass123"},
            format="json",
        )
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        read = client.get(f"/api/v1/disputes/my/{foreign.id}/messages/")
        assert read.status_code == 404

        write = client.post(
            f"/api/v1/disputes/my/{foreign.id}/messages/",
            {"body": "inject"},
            format="json",
        )
        assert write.status_code == 404

    def test_empty_body_rejected(self, auth_client, dispute):
        resp = auth_client.post(
            f"/api/v1/disputes/my/{dispute.id}/messages/",
            {"body": "   "},
            format="json",
        )
        assert resp.status_code == 400

    def test_admin_reply_flags_and_notifies(self, admin_client, user, dispute):
        from apps.notifications.models import Notification

        resp = admin_client.post(
            f"/api/v1/disputes/admin/{dispute.id}/messages/",
            {"body": "We refunded the duplicate charge."},
            format="json",
        )
        assert resp.status_code == 201
        assert resp.data["is_staff"] is True
        assert Notification.objects.filter(recipient=user).exists()

    def test_thread_ordered_chronologically(self, auth_client, dispute):
        DisputeMessage.objects.create(dispute=dispute, sender=dispute.user, body="first")
        DisputeMessage.objects.create(dispute=dispute, sender=dispute.user, body="second")
        listing = auth_client.get(f"/api/v1/disputes/my/{dispute.id}/messages/")
        bodies = [m["body"] for m in listing.data]
        assert bodies == ["first", "second"]
