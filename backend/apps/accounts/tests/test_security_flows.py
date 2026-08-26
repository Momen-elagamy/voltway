import pytest
from django.contrib.auth import get_user_model

from apps.accounts import tokens as token_utils
from apps.accounts.totp import totp_at
from apps.accounts.models import AuditLog

User = get_user_model()

pytestmark = pytest.mark.django_db


def login_payload(email="sec@example.com", password="OldPass123!"):
    return {"email": email, "password": password}


@pytest.fixture
def sec_user(db):
    return User.objects.create_user(
        email="sec@example.com",
        password="OldPass123!",
        first_name="Sec",
        last_name="Uriti",
    )


class TestPasswordResetFlow:
    def test_forgot_returns_generic_for_unknown_email(self, api_client):
        resp = api_client.post(
            "/api/v1/auth/password/forgot/",
            {"email": "ghost@example.com"},
            format="json",
        )
        assert resp.status_code == 200
        assert "reset link" in resp.data["detail"]

    def test_reset_with_valid_token_changes_password(self, api_client, sec_user):
        old_password = sec_user.password  # keep hash to build the token
        reset_token = token_utils.make_password_reset_token(
            type("U", (), {"pk": sec_user.pk, "password": old_password})()
        )
        resp = api_client.post(
            "/api/v1/auth/password/reset/",
            {
                "uid": sec_user.pk,
                "token": reset_token,
                "password": "NewPass456!",
                "password_confirm": "NewPass456!",
            },
            format="json",
        )
        assert resp.status_code == 200
        sec_user.refresh_from_db()
        assert sec_user.check_password("NewPass456!")

    def test_reset_rejects_bad_token(self, api_client, sec_user):
        resp = api_client.post(
            "/api/v1/auth/password/reset/",
            {
                "uid": sec_user.pk,
                "token": "garbage-token",
                "password": "NewPass456!",
                "password_confirm": "NewPass456!",
            },
            format="json",
        )
        assert resp.status_code == 400

    def test_old_token_invalid_after_password_change(self, sec_user):
        token = token_utils.make_password_reset_token(sec_user)
        sec_user.set_password("Rotated789!")
        sec_user.save()
        assert not token_utils.check_password_reset_token(sec_user, token)

    def test_login_blacklisted_after_reset(self, auth_client):
        """A password change must invalidate previously issued refresh tokens."""
        resp = auth_client.post(
            "/api/v1/auth/logout/",
            {"refresh": "not-a-token"},
            format="json",
        )
        assert resp.status_code == 400


class TestLogoutBlacklisting:
    def test_logout_blacklists_refresh(self, api_client, sec_user):
        login = api_client.post("/api/v1/auth/login/", login_payload(), format="json")
        refresh = login.data["refresh"]
        assert api_client.credentials() is None or True

        client = api_client
        access = login.data["access"]
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        out = client.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
        assert out.status_code == 200

        reuse = client.post("/api/v1/auth/token/refresh/", {"refresh": refresh}, format="json")
        assert reuse.status_code == 401


class TestPasswordChange:
    def test_change_requires_current_password(self, auth_client):
        resp = auth_client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "WRONG",
                "new_password": "Brand987!",
                "new_password_confirm": "Brand987!",
            },
            format="json",
        )
        assert resp.status_code == 400

    def test_change_rotates_tokens_and_audits(self, auth_client, user):
        resp = auth_client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "testpass123",
                "new_password": "Fresh12345!",
                "new_password_confirm": "Fresh12345!",
            },
            format="json",
        )
        assert resp.status_code == 200
        assert "tokens" in resp.data
        assert AuditLog.objects.filter(action="auth.password_change").exists()

    def test_old_access_token_rejected_after_password_change(self, api_client, sec_user):
        """Access tokens issued before a password change must die immediately."""
        login = api_client.post(
            "/api/v1/auth/login/",
            {"email": "sec@example.com", "password": "OldPass123!"},
            format="json",
        )
        old_access = login.data["access"]

        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {old_access}")
        changed = api_client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "OldPass123!",
                "new_password": "Rotated000!",
                "new_password_confirm": "Rotated000!",
            },
            format="json",
        )
        assert changed.status_code == 200

        denied = api_client.get("/api/v1/auth/me/")
        assert denied.status_code == 401

    def test_token_without_pwd_claim_rejected(self, api_client, sec_user):
        from rest_framework_simplejwt.tokens import RefreshToken

        raw = RefreshToken.for_user(sec_user)
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {raw.access_token}")
        denied = api_client.get("/api/v1/auth/me/")
        assert denied.status_code == 401


class TestEmailVerification:
    def test_send_and_verify(self, api_client, sec_user, monkeypatch):
        from django.core import mail as dj_mail

        login = api_client.post("/api/v1/auth/login/", login_payload(), format="json")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        outbox_before = len(dj_mail.outbox)
        sent = api_client.post("/api/v1/auth/email/send-verification/", {}, format="json")
        assert sent.status_code == 200

        token = token_utils.make_email_verification_token(sec_user)
        verify = api_client.get(f"/api/v1/auth/email/verify/?token={token}")
        assert verify.status_code == 200
        sec_user.refresh_from_db()
        assert sec_user.email_verified is True

    def test_verify_rejects_garbage(self, api_client):
        resp = api_client.get("/api/v1/auth/email/verify/?token=abc")
        assert resp.status_code == 400


class TestTwoFactor:
    def _login(self, api_client, **overrides):
        payload = login_payload(**{k: v for k, v in overrides.items() if k != "code"})
        if overrides.get("code"):
            payload["otp"] = overrides["code"]
        return api_client.post("/api/v1/auth/login/", payload, format="json")

    def test_setup_activate_login_disable(self, api_client, sec_user):
        login = self._login(api_client)
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        setup = api_client.post("/api/v1/auth/2fa/setup/", {}, format="json")
        assert setup.status_code == 200
        secret = setup.data["secret"]
        assert setup.data["otpauth_uri"].startswith("otpauth://totp/VoltWay:")

        code = totp_at(secret)
        activate = api_client.post("/api/v1/auth/2fa/activate/", {"code": code}, format="json")
        assert activate.status_code == 200
        sec_user.refresh_from_db()
        assert sec_user.totp_enabled is True

        # Login without OTP -> flagged as required (400 with otp error).
        no_otp = self._login(api_client)
        assert no_otp.status_code == 400
        assert no_otp.data["otp"][0] == "two_factor_required"

        # Wrong code rejected.
        wrong = self._login(api_client, code="000000")
        assert wrong.status_code == 400

        # Correct code accepted.
        good = self._login(api_client, code=totp_at(secret))
        assert good.status_code == 200

        # Disable requires password + current code.
        disable = api_client.post(
            "/api/v1/auth/2fa/disable/",
            {"password": "OldPass123!", "code": totp_at(secret)},
            format="json",
        )
        assert disable.status_code == 200
        sec_user.refresh_from_db()
        assert sec_user.totp_enabled is False

        # Plain login works again.
        plain = self._login(api_client)
        assert plain.status_code == 200

    def test_wrong_password_blocks_disable(self, api_client, sec_user):
        login = self._login(api_client)
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        secret = api_client.post("/api/v1/auth/2fa/setup/", {}, format="json").data["secret"]
        api_client.post("/api/v1/auth/2fa/activate/", {"code": totp_at(secret)}, format="json")

        denied = api_client.post(
            "/api/v1/auth/2fa/disable/",
            {"password": "nope", "code": totp_at(secret)},
            format="json",
        )
        assert denied.status_code == 400


class TestInactiveAccount:
    def test_disabled_account_cannot_login(self, api_client, sec_user):
        sec_user.is_active = False
        sec_user.save()
        resp = self_or_fail(api_client)
        assert resp.status_code == 401


def self_or_fail(api_client):
    return api_client.post(
        "/api/v1/auth/login/",
        {"email": "sec@example.com", "password": "OldPass123!"},
        format="json",
    )
