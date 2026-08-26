import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


@pytest.fixture
def api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


def _png_bytes(size=(10, 10)):
    buffer = io.BytesIO()
    Image.new("RGB", size, color=(0, 200, 100)).save(buffer, format="PNG")
    return buffer.getvalue()


class TestAvatarUploadValidation:
    def test_valid_png_upload(self, api):
        avatar = SimpleUploadedFile("avatar.png", _png_bytes(), content_type="image/png")
        resp = api.post("/api/v1/auth/me/avatar/", {"avatar": avatar}, format="multipart")
        assert resp.status_code == 200

    def test_rejects_oversized_file(self, api):
        big = b"x" * (2 * 1024 * 1024 + 1)
        avatar = SimpleUploadedFile("avatar.png", big, content_type="image/png")
        resp = api.post("/api/v1/auth/me/avatar/", {"avatar": avatar}, format="multipart")
        assert resp.status_code == 400
        assert "2 MB" in resp.data["detail"]

    def test_rejects_disallowed_content_type(self, api):
        svg = SimpleUploadedFile(
            "avatar.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>",
            content_type="image/svg+xml",
        )
        resp = api.post("/api/v1/auth/me/avatar/", {"avatar": svg}, format="multipart")
        assert resp.status_code == 400
        assert "JPEG" in resp.data["detail"] or "SVG" in resp.data["detail"] or "image" in resp.data["detail"]

    def test_rejects_disguised_payload(self, api):
        fake = SimpleUploadedFile("avatar.png", b"definitely not an image", content_type="image/png")
        resp = api.post("/api/v1/auth/me/avatar/", {"avatar": fake}, format="multipart")
        assert resp.status_code == 400
