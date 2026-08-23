"""Regression tests for Phase 1 critical fixes.

Covers:
1. Admin viewsets return 403 (not 200 + empty list) for non-admin users.
2. Owner-application rejection persists ``rejection_reason``.
3. ``page_size`` query parameter is honored and capped.
"""

import pytest
from django.contrib.auth import get_user_model

from apps.accounts.models import ApplicationStatus, OwnerApplication
from apps.notifications.models import Notification
from apps.stations.models import Station, StationStatus

User = get_user_model()


@pytest.fixture
def station(db):
    owner = User.objects.create_user(
        email="stowner@example.com",
        password="testpass123",
        role="station_owner",
    )
    return Station.objects.create(
        owner=owner,
        name="Test Station",
        address="1 Test St",
        city="Cairo",
        latitude=30.0444,
        longitude=31.2357,
        status=StationStatus.ACTIVE,
    )


class TestAdminViewsetPermissions:
    """Fix 1: non-admins must get 403 instead of 200 with an empty list."""

    URLS = [
        "/api/v1/bookings/admin/",
        "/api/v1/reviews/admin/",
        "/api/v1/notifications/admin/",
    ]

    def test_non_admin_gets_403(self, station_owner_client):
        for url in self.URLS:
            resp = station_owner_client.get(url)
            assert resp.status_code == 403, f"{url} returned {resp.status_code}"

    def test_anonymous_gets_401(self, client):
        for url in self.URLS:
            resp = client.get(url)
            assert resp.status_code == 401, f"{url} returned {resp.status_code}"

    def test_admin_gets_200(self, admin_client, user):
        Notification.objects.create(
            recipient=user,
            title="Hello",
            message="World",
        )
        assert admin_client.get("/api/v1/bookings/admin/").status_code == 200
        assert admin_client.get("/api/v1/reviews/admin/").status_code == 200

        resp = admin_client.get("/api/v1/notifications/admin/")
        assert resp.status_code == 200
        assert resp.data["count"] == 1


class TestOwnerApplicationRejectionReason:
    """Fix 2: rejection_reason sent by the frontend must be stored."""

    def test_reject_persists_rejection_reason(self, admin_client, station_owner):
        application = OwnerApplication.objects.create(
            user=station_owner,
            business_name="Volt Stations",
            business_type="llc",
            business_phone="+201000000000",
            business_address="1 Test St",
            business_city="Cairo",
        )
        resp = admin_client.post(
            f"/api/v1/auth/admin/owner-applications/{application.pk}/action/",
            {"action": "reject", "rejection_reason": "Documents invalid"},
            content_type="application/json",
        )
        assert resp.status_code == 200

        application.refresh_from_db()
        assert application.status == ApplicationStatus.REJECTED
        assert application.rejection_reason == "Documents invalid"


class TestPageSizeQueryParam:
    """Fix 3: page_size must be honored and capped at max_page_size."""

    @pytest.fixture(autouse=True)
    def stations(self, db, station):
        owner = station.owner
        created = [station]
        for i in range(5):
            created.append(
                Station.objects.create(
                    owner=owner,
                    name=f"Station {i}",
                    address=f"{i} Test St",
                    city="Giza",
                    latitude=29.9 + i / 100,
                    longitude=31.2 + i / 100,
                    status=StationStatus.ACTIVE,
                )
            )
        return created

    def test_page_size_respected(self, client):
        resp = client.get("/api/v1/stations/", {"page_size": 3})
        assert resp.status_code == 200
        assert len(resp.data["results"]) == 3

    def test_page_size_capped_at_max(self, client):
        from config.pagination import DefaultPagination

        resp = client.get("/api/v1/stations/", {"page_size": 9999})
        assert resp.status_code == 200
        # All fixtures (6) are below the cap, so all are returned.
        assert len(resp.data["results"]) == 6
        assert DefaultPagination.max_page_size == 200
