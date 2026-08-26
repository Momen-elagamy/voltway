import pytest

from apps.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)
from apps.notifications.services import send_notification, send_notification_by_id

pytestmark = pytest.mark.django_db


class TestPreferences:
    def test_get_default_preferences(self, auth_client):
        resp = auth_client.get("/api/v1/notifications/my/preferences/")
        assert resp.status_code == 200
        assert resp.data["muted_types"] == []

    def test_patch_mutes_type(self, auth_client, user):
        resp = auth_client.patch(
            "/api/v1/notifications/my/preferences/",
            {"muted_types": ["general", "payout_requested"]},
            format="json",
        )
        assert resp.status_code == 200
        send_notification(user, "general", "t", "m")
        assert Notification.objects.filter(recipient=user).count() == 0

    def test_non_muted_still_delivered(self, user):
        send_notification(user, "booking_confirmed", "Booked!", "See you")
        assert Notification.objects.filter(recipient=user).count() == 1

    def test_invalid_type_rejected(self, auth_client):
        resp = auth_client.patch(
            "/api/v1/notifications/my/preferences/",
            {"muted_types": ["not_a_type"]},
            format="json",
        )
        assert resp.status_code == 400


class TestTemplates:
    def test_template_overrides_copy(self, station_owner):
        NotificationTemplate.objects.create(
            key="station_approved",
            title="Custom title for {station}",
            message="Hello {name}, {station} is live!",
        )
        notification = send_notification(
            station_owner,
            "station_approved",
            "Fallback title",
            "Fallback body",
            context={"station": "HQ", "name": "Sam"},
        )
        assert notification.title == "Custom title for HQ"
        assert notification.message == "Hello Sam, HQ is live!"

    def test_inactive_template_falls_back(self, station_owner):
        NotificationTemplate.objects.create(
            key="station_approved",
            title="Ignored",
            message="Ignored too",
            is_active=False,
        )
        notification = send_notification(station_owner, "station_approved", "Real", "Body")
        assert notification.title == "Real"

    def test_bad_placeholders_fall_back(self, station_owner):
        NotificationTemplate.objects.create(
            key="station_approved",
            title="Hi {missing_var}",
            message="{also_missing}",
        )
        notification = send_notification(station_owner, "station_approved", "Safe", "Body")
        assert notification.title == "Safe"

    def test_admin_crud_and_permissions(self, admin_client, auth_client, db):
        create = admin_client.post(
            "/api/v1/notifications/admin/templates/",
            {"key": "general", "title": "{title}", "message": "{message}"},
            format="json",
        )
        assert create.status_code == 201

        listing = admin_client.get("/api/v1/notifications/admin/templates/")
        assert listing.status_code == 200

        # Customers must never touch templates.
        denied_list = auth_client.get("/api/v1/notifications/admin/templates/")
        assert denied_list.status_code in (401, 403)
        denied_create = auth_client.post(
            "/api/v1/notifications/admin/templates/",
            {"key": "x", "title": "t", "message": "m"},
            format="json",
        )
        assert denied_create.status_code == 403


class TestAdminSend:
    def test_admin_send_creates_notification(self, admin_client, user):
        resp = admin_client.post(
            "/api/v1/notifications/admin/",
            {
                "recipient": user.id,
                "notification_type": "general",
                "title": "Maintenance window",
                "message": "Network upgrade at 02:00 UTC.",
            },
            format="json",
        )
        assert resp.status_code == 201
        assert Notification.objects.filter(recipient=user, title="Maintenance window").exists()

    def test_muted_recipient_rejected(self, admin_client, user):
        NotificationPreference.objects.create(user=user, muted_types=["general"])
        resp = admin_client.post(
            "/api/v1/notifications/admin/",
            {
                "recipient": user.id,
                "notification_type": "general",
                "title": "t",
                "message": "m",
            },
            format="json",
        )
        assert resp.status_code == 403


class TestUnreadFlow:
    def test_mark_read_and_count(self, api_client, user):
        n1 = send_notification(user, "general", "One", "m")
        n2 = send_notification(user, "general", "Two", "m")

        client = api_client
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "testpass123"},
            format="json",
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        count = client.get("/api/v1/notifications/my/unread_count/")
        assert count.json()["unread_count"] == 2

        mark = client.post(f"/api/v1/notifications/my/{n1.id}/mark_read/")
        assert mark.json()["is_read"] is True

        count2 = client.get("/api/v1/notifications/my/unread_count/")
        assert count2.json()["unread_count"] == 1

        all_read = client.post("/api/v1/notifications/my/mark_all_read/")
        assert all_read.json()["marked_read"] == 1

