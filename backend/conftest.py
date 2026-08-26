import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")
django.setup()

import pytest  # noqa: E402

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.cache import cache  # noqa: E402
from rest_framework.test import APIClient  # noqa: E402

User = get_user_model()


@pytest.fixture(autouse=True)
def clear_cache_between_tests():
    """Keep DRF throttles deterministic: each test starts with an empty cache."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture(autouse=True)
def celery_eager_mode(settings):
    """Run Celery tasks synchronously in tests so results are deterministic
    whether or not a Redis broker is available."""
    settings.CELERY_TASK_ALWAYS_EAGER = True
    settings.CELERY_TASK_EAGER_PROPAGATES = False


@pytest.fixture
def api_client():
    return APIClient()


def _login_client(email, password):
    """Build an INDEPENDENT authenticated client per fixture.

    Sharing one underlying APIClient caused credentials from a second
    fixture (e.g. auth_client) to silently overwrite those set by an
    earlier one (e.g. admin_client) inside the same test.
    """
    client = APIClient()
    response = client.post(
        "/api/v1/auth/login/",
        {"email": email, "password": password},
        content_type="application/json",
    )
    token = response.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="test@example.com",
        password="testpass123",
        first_name="Test",
        last_name="User",
    )


@pytest.fixture
def station_owner(db):
    return User.objects.create_user(
        email="owner@example.com",
        password="testpass123",
        first_name="Station",
        last_name="Owner",
        role="station_owner",
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(
        email="admin@example.com",
        password="testpass123",
        first_name="Admin",
        last_name="User",
    )


@pytest.fixture
def auth_client(user, db):
    return _login_client("test@example.com", "testpass123")


@pytest.fixture
def station_owner_client(station_owner, db):
    return _login_client("owner@example.com", "testpass123")


@pytest.fixture
def admin_client(admin_user, db):
    return _login_client("admin@example.com", "testpass123")
