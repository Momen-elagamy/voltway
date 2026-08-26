import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.reviews.models import Review
from apps.stations.models import Station, StationStatus

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def driver(db):
    return User.objects.create_user(
        email="jane.doe@gmail.com", password="testpass123", first_name="Jane"
    )


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="reviewowner@example.com", password="testpass123", role="station_owner"
    )


@pytest.fixture
def stranger(db):
    return User.objects.create_user(email="stranger@example.com", password="testpass123")


@pytest.fixture
def station(owner):
    return Station.objects.create(
        owner=owner, name="Review Station", address="A", city="C",
        latitude=0, longitude=0, status=StationStatus.ACTIVE,
    )


@pytest.fixture
def review(driver, station):
    return Review.objects.create(
        station=station, driver=driver, rating=4, title="Good", comment="Nice"
    )


def _api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


class TestReviewPrivacy:
    def test_anonymous_sees_masked_email(self, api_client, review):
        resp = api_client.get(
            f"/api/v1/stations/{review.station_id}/reviews/"
        )
        assert resp.status_code == 200
        emails = [r["driver_email"] for r in resp.data]
        assert emails == ["j***@gmail.com"]

    def test_station_owner_sees_full_email(self, owner, review, station):
        resp = _api(owner).get(f"/api/v1/stations/{station.id}/reviews/")
        assert resp.status_code == 200
        assert resp.data[0]["driver_email"] == "jane.doe@gmail.com"

    def test_other_owner_cannot_see_full_email(self, review, station):
        other_owner = User.objects.create_user(
            email="otherowner@example.com", password="testpass123", role="station_owner"
        )
        resp = _api(other_owner).get(f"/api/v1/stations/{station.id}/reviews/")
        assert resp.data[0]["driver_email"] == "j***@gmail.com"


class TestReviewImmutability:
    def test_cannot_repoint_review_to_foreign_session_on_update(
        self, driver, review, stranger
    ):
        from apps.charging.models import ChargingSession
        from apps.stations.models import Connector

        foreign_owner = User.objects.create_user(
            email="fowner@example.com", password="x", role="station_owner"
        )
        foreign_station = Station.objects.create(
            owner=foreign_owner,
            name="Foreign", address="A", city="C",
            latitude=0, longitude=0, status=StationStatus.ACTIVE,
        )
        connector = Connector.objects.create(
            station=foreign_station, connector_type="ccs", power_kw=50,
            price_per_kwh="0.25",
        )
        foreign_session = ChargingSession.objects.create(
            station=foreign_station, connector=connector, driver=stranger,
            start_time="2026-01-01T10:00:00Z", status="completed",
        )

        resp = _api(driver).patch(
            f"/api/v1/reviews/my/{review.id}/",
            {"charging_session": foreign_session.id},
            format="json",
        )
        assert resp.status_code == 200
        review.refresh_from_db()
        assert review.charging_session is None
