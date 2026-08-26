"""Hardening tests for the auth endpoints added during the Auth UX overhaul.

Covers:
- Clear, non-generic error messages (duplicate email, weak password, bad phone).
- No privilege escalation through public registration payloads.
- Strict role separation on the three login surfaces (general / owner / admin).
- Admin endpoints return 403 (not hidden) for non-admin users.
- Token refresh flow including blacklisted/invalid refresh tokens.
"""

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

import pytest

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


@pytest.fixture
def driver(db):
    return User.objects.create_user(email="driver@example.com", password="StrongPass123!")


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="owner@example.com", password="StrongPass123!", role="station_owner"
    )


@pytest.fixture
def admin(db):
    return User.objects.create_superuser(email="admin@example.com", password="StrongPass123!")


# ===== Registration validation messages =====


class TestRegisterValidationMessages:
    def _payload(self, **overrides):
        data = {
            "email": "fresh@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
            "first_name": "Fresh",
            "last_name": "User",
        }
        data.update(overrides)
        return data

    def test_duplicate_email_is_400_with_clear_message(self, db):
        User.objects.create_user(email="taken@example.com", password="StrongPass123!")
        resp = APIClient().post("/api/v1/auth/register/", self._payload(email="taken@example.com"), format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        assert "already exists" in str(resp.data["email"][0]).lower()

    def test_duplicate_email_case_insensitive(self, db):
        User.objects.create_user(email="taken@example.com", password="StrongPass123!")
        resp = APIClient().post("/api/v1/auth/register/", self._payload(email="TAKEN@EXAMPLE.COM"), format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        assert "already exists" in str(resp.data["email"][0]).lower()

    def test_weak_password_lists_requirement(self, db):
        resp = APIClient().post("/api/v1/auth/register/", self._payload(password="123", password_confirm="123"), format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        assert "at least 8" in str(resp.data["password"][0])

    def test_common_password_rejected(self, db):
        resp = APIClient().post(
            "/api/v1/auth/register/",
            self._payload(password="password123", password_confirm="password123"),
            format="json",
        )
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_invalid_phone_rejected_with_clear_message(self, db):
        resp = APIClient().post("/api/v1/auth/register/", self._payload(phone_number="not-a-phone"), format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        assert "valid phone number" in str(resp.data["phone_number"][0])

    def test_valid_phone_accepted_and_stripped(self, db):
        resp = APIClient().post("/api/v1/auth/register/", self._payload(phone_number=" 555-0100 "), format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        user = User.objects.get(email="fresh@example.com")
        assert user.phone_number == "555-0100"

    def test_blank_phone_allowed(self, db):
        resp = APIClient().post("/api/v1/auth/register/", self._payload(phone_number=""), format="json")
        assert resp.status_code == status.HTTP_201_CREATED


# ===== Privilege escalation guards =====


class TestRegistrationRoleEscalation:
    @pytest.mark.parametrize("path", ["/api/v1/auth/register/", "/api/v1/auth/owner/register/"])
    def test_role_field_in_payload_is_never_honored(self, db, path):
        payload = {
            "email": "escalate@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
            "first_name": "Up",
            "last_name": "Escalator",
            "role": "admin",
            "is_staff": True,
            "is_superuser": True,
        }
        resp = APIClient().post(path, payload, format="json")
        assert resp.status_code == status.HTTP_201_CREATED
        user = User.objects.get(email="escalate@example.com")
        expected_role = "station_owner" if "owner" in path else "customer"
        assert user.role == expected_role
        assert user.is_staff is False
        assert user.is_superuser is False

    def test_no_public_endpoint_creates_admin(self, db):
        """The only supported admin creation path is createsuperuser."""
        from django.core.management import call_command

        call_command("createsuperuser", "--noinput", email="cli-admin@example.com", verbosity=0)
        admin = User.objects.get(email="cli-admin@example.com")
        assert admin.role == "admin"
        assert admin.is_staff and admin.is_superuser


# ===== Login role separation =====


class TestLoginRoleSeparation:
    def test_general_login_works_for_all_roles(self, driver, owner, admin):
        for user, password in [
            (driver, "StrongPass123!"),
            (owner, "StrongPass123!"),
            (admin, "StrongPass123!"),
        ]:
            resp = APIClient().post(
                "/api/v1/auth/login/", {"email": user.email, "password": password}, format="json"
            )
            assert resp.status_code == status.HTTP_200_OK, f"failed for {user.role}"
            assert "access" in resp.data and "refresh" in resp.data

    @pytest.mark.parametrize("other", ["driver", "admin"])
    def test_owner_login_rejects_non_owners(self, owner, other, request):
        user = request.getfixturevalue(other)
        resp = APIClient().post(
            "/api/v1/auth/owner/login/",
            {"email": user.email, "password": "StrongPass123!"},
            format="json",
        )
        assert resp.status_code in (status.HTTP_400_BAD_REQUEST, status.HTTP_401_UNAUTHORIZED)

    def test_owner_login_error_message_is_clear(self, driver):
        resp = APIClient().post(
            "/api/v1/auth/owner/login/",
            {"email": driver.email, "password": "StrongPass123!"},
            format="json",
        )
        body = str(resp.data)
        assert "station owner" in body.lower()


# ===== Admin endpoint protection =====


class TestAdminEndpointPermissions:
    def _assert_forbidden_for(self, path, requester_fixture, request):
        user = request.getfixturevalue(requester_fixture)
        resp = _auth_client(user).get(path)
        assert resp.status_code == status.HTTP_403_FORBIDDEN, f"{requester_fixture} hit {path}"

    def test_users_list_forbidden_for_driver_and_owner(self, driver, owner, request):
        for fixture in ("driver", "owner"):
            self._assert_forbidden_for("/api/v1/auth/admin/users/", fixture, request)

    def test_audit_logs_forbidden_for_driver_and_owner(self, driver, owner, request):
        for fixture in ("driver", "owner"):
            self._assert_forbidden_for("/api/v1/auth/admin/audit-logs/", fixture, request)

    def test_admin_users_list_ok_for_admin(self, admin):
        resp = _auth_client(admin).get("/api/v1/auth/admin/users/")
        assert resp.status_code == status.HTTP_200_OK


# ===== Refresh token flow =====


class TestRefreshFlow:
    def test_refresh_rotates_tokens(self, db, driver):
        login = APIClient().post(
            "/api/v1/auth/login/", {"email": driver.email, "password": "StrongPass123!"}, format="json"
        )
        old_refresh = login.data["refresh"]
        resp = APIClient().post("/api/v1/auth/token/refresh/", {"refresh": old_refresh}, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert "access" in resp.data

    def test_blacklisted_refresh_rejected(self, db, driver):
        login = APIClient().post(
            "/api/v1/auth/login/", {"email": driver.email, "password": "StrongPass123!"}, format="json"
        )
        old_refresh = login.data["refresh"]
        APIClient().post("/api/v1/auth/token/refresh/", {"refresh": old_refresh}, format="json")
        # ROTATE_REFRESH_TOKENS + BLACKLIST_AFTER_ROTATION -> the old token is dead.
        resp = APIClient().post("/api/v1/auth/token/refresh/", {"refresh": old_refresh}, format="json")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED

    def test_garbage_refresh_rejected(self, db):
        resp = APIClient().post("/api/v1/auth/token/refresh/", {"refresh": "garbage"}, format="json")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED
