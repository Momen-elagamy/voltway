import pytest
from django.contrib.auth import get_user_model

from apps.stations.models import FavoriteStation, Station

User = get_user_model()

pytestmark = pytest.mark.django_db


@pytest.fixture
def public_station(station_owner):
    return Station.objects.create(
        owner=station_owner,
        name="Fav Station",
        address="2 Fav Ave",
        city="Favtown",
        latitude="40.100000",
        longitude="-74.100000",
        status="active",
    )


class TestFavorites:
    def test_add_and_remove_favorite(self, auth_client, public_station):
        add = auth_client.post(f"/api/v1/stations/{public_station.id}/favorite/")
        assert add.status_code == 201
        assert FavoriteStation.objects.count() == 1

        # idempotent second add
        again = auth_client.post(f"/api/v1/stations/{public_station.id}/favorite/")
        assert again.status_code == 200
        assert FavoriteStation.objects.count() == 1

        listing = auth_client.get("/api/v1/stations/favorites/")
        assert listing.status_code == 200
        assert len(listing.data) == 1

        detail = auth_client.get(f"/api/v1/stations/{public_station.id}/")
        assert detail.json()["is_favorite"] is True

        remove = auth_client.delete(f"/api/v1/stations/{public_station.id}/favorite/")
        assert remove.status_code == 200
        listing2 = auth_client.get("/api/v1/stations/favorites/")
        assert len(listing2.data) == 0

    def test_requires_authentication(self, api_client, public_station):
        resp = api_client.post(f"/api/v1/stations/{public_station.id}/favorite/")
        assert resp.status_code == 401

    def test_favorites_list_isolated_per_user(self, station_owner_client, user, public_station):
        """Owner A cannot see driver's favorites; each queryset filters by request.user."""
        from rest_framework.test import APIClient

        login = APIClient().post(
            "/api/v1/auth/login/",
            {"email": "owner@example.com", "password": "testpass123"},
            format="json",
        )
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        client.post(f"/api/v1/stations/{public_station.id}/favorite/")

        other = User.objects.create_user(email="other@example.com", password="testpass123x")
        login2 = APIClient().post(
            "/api/v1/auth/login/",
            {"email": other.email, "password": "testpass123x"},
            format="json",
        )
        client2 = APIClient()
        client2.credentials(HTTP_AUTHORIZATION=f"Bearer {login2.data['access']}")

        listing = client2.get("/api/v1/stations/favorites/")
        assert len(listing.data) == 0
