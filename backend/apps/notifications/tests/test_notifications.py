import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.notifications.models import Notification, NotificationType
from apps.notifications.services import send_notification

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="notif@example.com", password="testpass123",
    )


class TestNotificationService:
    def test_send_notification(self, user):
        notif = send_notification(
            recipient=user,
            notification_type=NotificationType.BOOKING_CONFIRMED,
            title="Booking Confirmed",
            message="Your booking has been confirmed.",
        )
        assert notif.recipient == user
        assert notif.notification_type == NotificationType.BOOKING_CONFIRMED
        assert notif.is_read is False

    def test_notification_str(self, user):
        notif = send_notification(
            recipient=user,
            notification_type=NotificationType.GENERAL,
            title="Test",
            message="Test message",
        )
        assert str(notif) == "Test -> notif@example.com"


class TestNotificationAPI:
    @pytest.fixture
    def api(self, user):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(user)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    def test_list_notifications(self, api, user):
        send_notification(
            recipient=user,
            notification_type=NotificationType.GENERAL,
            title="Test", message="Test",
        )
        resp = api.get("/api/v1/notifications/my/")
        assert resp.status_code == 200

    def test_mark_read(self, api, user):
        notif = send_notification(
            recipient=user,
            notification_type=NotificationType.GENERAL,
            title="Test", message="Test",
        )
        resp = api.post(f"/api/v1/notifications/my/{notif.id}/mark_read/")
        assert resp.status_code == 200
        notif.refresh_from_db()
        assert notif.is_read is True

    def test_unread_count(self, api, user):
        send_notification(
            recipient=user,
            notification_type=NotificationType.GENERAL,
            title="Test", message="Test",
        )
        resp = api.get("/api/v1/notifications/my/unread_count/")
        assert resp.status_code == 200
        assert resp.data["unread_count"] == 1

    def test_mark_all_read(self, api, user):
        send_notification(
            recipient=user, notification_type=NotificationType.GENERAL,
            title="Test 1", message="Test",
        )
        send_notification(
            recipient=user, notification_type=NotificationType.GENERAL,
            title="Test 2", message="Test",
        )
        resp = api.post("/api/v1/notifications/my/mark_all_read/")
        assert resp.status_code == 200
        assert resp.data["marked_read"] == 2
