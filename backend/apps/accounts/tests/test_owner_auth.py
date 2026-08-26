from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

import pytest

from apps.accounts.models import OwnerApplication

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


@pytest.fixture
def customer(db):
    return User.objects.create_user(
        email="cust@example.com", password="pass1234",
    )


@pytest.fixture
def pending_owner(db):
    return User.objects.create_user(
        email="pending@example.com", password="pass1234",
        role="station_owner", first_name="Pending", last_name="Owner",
    )


@pytest.fixture
def approved_owner(db):
    return User.objects.create_user(
        email="approved@example.com", password="pass1234",
        role="station_owner", first_name="Approved", last_name="Owner",
    )


@pytest.fixture
def rejected_owner(db):
    return User.objects.create_user(
        email="rejected@example.com", password="pass1234",
        role="station_owner", first_name="Rejected", last_name="Owner",
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(
        email="adminauth@example.com", password="pass1234",
    )


@pytest.fixture
def approved_application(approved_owner):
    return OwnerApplication.objects.create(
        user=approved_owner,
        business_name="Approved Biz",
        business_type="individual",
        business_phone="555-0100",
        business_address="123 Main",
        business_city="Austin",
        status="approved",
        reviewed_at=timezone.now(),
    )


@pytest.fixture
def pending_application(pending_owner):
    return OwnerApplication.objects.create(
        user=pending_owner,
        business_name="Pending Biz",
        business_type="llc",
        business_phone="555-0101",
        business_address="456 Oak",
        business_city="Dallas",
        status="pending",
    )


@pytest.fixture
def rejected_application(rejected_owner):
    return OwnerApplication.objects.create(
        user=rejected_owner,
        business_name="Rejected Biz",
        business_type="corporation",
        business_phone="555-0102",
        business_address="789 Elm",
        business_city="Houston",
        status="rejected",
        rejection_reason="Incomplete documents",
        reviewed_at=timezone.now(),
    )


# ===== Owner Registration Tests =====


class TestOwnerRegister:
    def test_register_creates_station_owner(self, db):
        resp = APIClient().post("/api/v1/auth/owner/register/", {
            "email": "newowner@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
            "first_name": "New",
            "last_name": "Owner",
        }, format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        assert resp.data["user"]["role"] == "station_owner"
        assert "tokens" in resp.data

    def test_register_duplicate_email_fails(self, db):
        User.objects.create_user(email="dup@example.com", password="pass123", role="station_owner")
        resp = APIClient().post("/api/v1/auth/owner/register/", {
            "email": "dup@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
        }, format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_password_mismatch_fails(self, db):
        resp = APIClient().post("/api/v1/auth/owner/register/", {
            "email": "mismatch@example.com",
            "password": "StrongPass123!",
            "password_confirm": "Different456!",
        }, format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST


# ===== Owner Login Tests =====


class TestOwnerLogin:
    def test_owner_login_succeeds(self, pending_owner, pending_application):
        resp = APIClient().post("/api/v1/auth/owner/login/", {
            "email": "pending@example.com", "password": "pass1234",
        }, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert "access" in resp.data

    def test_customer_login_rejected(self, customer):
        resp = APIClient().post("/api/v1/auth/owner/login/", {
            "email": "cust@example.com", "password": "pass1234",
        }, format="json")
        assert resp.status_code in (status.HTTP_401_UNAUTHORIZED, status.HTTP_400_BAD_REQUEST)

    def test_admin_login_rejected(self, admin_user):
        resp = APIClient().post("/api/v1/auth/owner/login/", {
            "email": "adminauth@example.com", "password": "pass1234",
        }, format="json")
        assert resp.status_code in (status.HTTP_401_UNAUTHORIZED, status.HTTP_400_BAD_REQUEST)

    def test_wrong_password_rejected(self, pending_owner):
        resp = APIClient().post("/api/v1/auth/owner/login/", {
            "email": "pending@example.com", "password": "wrongpass",
        }, format="json")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED


# ===== Onboarding Status Tests =====


class TestOnboardingStatus:
    def test_customer_cannot_read_owner_status(self, customer):
        client = _auth_client(customer)
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_no_application_returns_none(self, pending_owner):
        client = _auth_client(pending_owner)
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["has_application"] is False
        assert resp.data["status"] is None

    def test_pending_application_returns_pending(self, pending_owner, pending_application):
        client = _auth_client(pending_owner)
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.data["has_application"] is True
        assert resp.data["status"] == "pending"

    def test_approved_application_returns_approved(self, approved_owner, approved_application):
        client = _auth_client(approved_owner)
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.data["status"] == "approved"

    def test_rejected_application_returns_rejected(self, rejected_owner, rejected_application):
        client = _auth_client(rejected_owner)
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.data["status"] == "rejected"
        assert resp.data["rejection_reason"] == "Incomplete documents"


# ===== Onboarding Submission Tests =====


class TestOnboardingSubmission:
    def test_customer_cannot_submit_owner_application(self, customer):
        client = _auth_client(customer)
        resp = client.put("/api/v1/auth/owner/onboarding/", {
            "business_name": "Not Owner",
        }, format="json")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_create_application(self, pending_owner):
        client = _auth_client(pending_owner)
        resp = client.put("/api/v1/auth/owner/onboarding/", {
            "business_name": "My Biz",
            "business_type": "llc",
            "business_phone": "555-9999",
            "business_address": "100 Tech Dr",
            "business_city": "Austin",
        }, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == "pending"
        assert resp.data["business_name"] == "My Biz"

    def test_update_application_resets_to_pending(self, approved_owner, approved_application):
        client = _auth_client(approved_owner)
        client.patch("/api/v1/auth/owner/onboarding/", {
            "business_name": "Updated Name",
        }, format="json")
        resp = client.get("/api/v1/auth/owner/status/")
        assert resp.data["status"] == "approved"

    def test_cannot_update_approved_application(self, approved_owner, approved_application):
        client = _auth_client(approved_owner)
        resp = client.put("/api/v1/auth/owner/onboarding/", {
            "business_name": "Nope",
            "business_type": "llc",
            "business_phone": "555-0000",
            "business_address": "000",
            "business_city": "Test",
        }, format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_unauthenticated_cannot_submit(self):
        resp = APIClient().put("/api/v1/auth/owner/onboarding/", {
            "business_name": "Test",
        }, format="json")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED


# ===== Admin Approval Tests =====


class TestAdminApproval:
    def test_admin_can_approve(self, admin_user, pending_owner, pending_application):
        client = _auth_client(admin_user)
        resp = client.post(
            f"/api/v1/auth/admin/owner-applications/{pending_application.id}/action/",
            {"action": "approve"}, format="json",
        )
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == "approved"

    def test_admin_can_reject(self, admin_user, pending_owner, pending_application):
        client = _auth_client(admin_user)
        resp = client.post(
            f"/api/v1/auth/admin/owner-applications/{pending_application.id}/action/",
            {"action": "reject", "rejection_reason": "Missing docs"}, format="json",
        )
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["status"] == "rejected"
        assert resp.data["rejection_reason"] == "Missing docs"

    def test_admin_invalid_action_fails(self, admin_user, pending_owner, pending_application):
        client = _auth_client(admin_user)
        resp = client.post(
            f"/api/v1/auth/admin/owner-applications/{pending_application.id}/action/",
            {"action": "invalid"}, format="json",
        )
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_admin_list_applications(self, admin_user, pending_application, approved_application):
        client = _auth_client(admin_user)
        resp = client.get("/api/v1/auth/admin/owner-applications/")
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["count"] == 2

    def test_admin_filter_by_status(self, admin_user, pending_application, approved_application):
        client = _auth_client(admin_user)
        resp = client.get("/api/v1/auth/admin/owner-applications/?status=pending")
        assert resp.data["count"] == 1

    def test_non_admin_cannot_approve(self, approved_owner, pending_owner, pending_application):
        client = _auth_client(approved_owner)
        resp = client.post(
            f"/api/v1/auth/admin/owner-applications/{pending_application.id}/action/",
            {"action": "approve"}, format="json",
        )
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_non_admin_cannot_list(self, approved_owner):
        client = _auth_client(approved_owner)
        resp = client.get("/api/v1/auth/admin/owner-applications/")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_404_for_nonexistent_application(self, admin_user):
        client = _auth_client(admin_user)
        resp = client.post(
            "/api/v1/auth/admin/owner-applications/99999/action/",
            {"action": "approve"}, format="json",
        )
        assert resp.status_code == status.HTTP_404_NOT_FOUND


# ===== Onboarding Gate Tests =====


class TestOnboardingGate:
    def test_pending_owner_blocked_from_dashboard(self, pending_owner, pending_application):
        from apps.stations.models import Station, StationStatus

        station = Station.objects.create(
            owner=pending_owner, name="S", address="1", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        client = _auth_client(pending_owner)
        resp = client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_approved_owner_allowed(self, approved_owner, approved_application):
        from apps.stations.models import Station, StationStatus

        station = Station.objects.create(
            owner=approved_owner, name="S", address="1", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        client = _auth_client(approved_owner)
        resp = client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_200_OK

    def test_rejected_owner_blocked(self, rejected_owner, rejected_application):
        from apps.stations.models import Station, StationStatus

        station = Station.objects.create(
            owner=rejected_owner, name="S", address="1", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        client = _auth_client(rejected_owner)
        resp = client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_owner_without_application_allowed(self, owner_no_app):
        from apps.stations.models import Station, StationStatus

        station = Station.objects.create(
            owner=owner_no_app, name="S", address="1", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        client = _auth_client(owner_no_app)
        resp = client.get("/api/v1/owner/dashboard/")
        assert resp.status_code == status.HTTP_200_OK


@pytest.fixture
def owner_no_app(db):
    return User.objects.create_user(
        email="noapp@example.com", password="pass1234",
        role="station_owner", first_name="NoApp", last_name="Owner",
    )


# ===== UserSerializer Onboarding Status =====


class TestUserSerializerOnboarding:
    def test_customer_has_null_onboarding(self, customer):
        client = _auth_client(customer)
        resp = client.get("/api/v1/auth/me/")
        assert resp.data["onboarding_status"] is None

    def test_owner_with_application_shows_status(self, pending_owner, pending_application):
        client = _auth_client(pending_owner)
        resp = client.get("/api/v1/auth/me/")
        assert resp.data["onboarding_status"] == "pending"

    def test_owner_without_application_shows_none(self, owner_no_app):
        client = _auth_client(owner_no_app)
        resp = client.get("/api/v1/auth/me/")
        assert resp.data["onboarding_status"] is None
