import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")
django.setup()

import pytest  # noqa: E402

from django.contrib.auth import get_user_model  # noqa: E402

User = get_user_model()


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
def auth_client(client, user):
    response = client.post(
        "/api/v1/auth/login/",
        {"email": "test@example.com", "password": "testpass123"},
        content_type="application/json",
    )
    token = response.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def station_owner_client(client, station_owner):
    response = client.post(
        "/api/v1/auth/login/",
        {"email": "owner@example.com", "password": "testpass123"},
        content_type="application/json",
    )
    token = response.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def admin_client(client, admin_user):
    response = client.post(
        "/api/v1/auth/login/",
        {"email": "admin@example.com", "password": "testpass123"},
        content_type="application/json",
    )
    token = response.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client
