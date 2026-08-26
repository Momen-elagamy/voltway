import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.charging.models import ChargingSession
from apps.stations.models import Connector, Station, StationStatus

pytestmark = pytest.mark.django_db


@pytest.fixture
def driver(db):
    from django.contrib.auth import get_user_model

    User = get_user_model()
    return User.objects.create_user(email="stopdriver@example.com", password="testpass123")


@pytest.fixture
def station_owner(db):
    from django.contrib.auth import get_user_model

    User = get_user_model()
    return User.objects.create_user(
        email="stopowner@example.com", password="testpass123", role="station_owner"
    )


@pytest.fixture
def in_progress_session(driver, station_owner):
    station = Station.objects.create(
        owner=station_owner, name="Stop Station", address="A", city="C",
        latitude=0, longitude=0, status=StationStatus.ACTIVE,
    )
    connector = Connector.objects.create(
        station=station, connector_type="ccs", power_kw=150,
        price_per_kwh="0.30",
    )
    return ChargingSession.objects.create(
        station=station, connector=connector, driver=driver,
        start_time=timezone.now() - timezone.timedelta(minutes=30),
        status="in_progress",
    )


def _api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


class TestStopSessionValidation:
    def _stop(self, session, energy):
        return _api(session.driver).post(
            f"/api/v1/charging/manage/{session.id}/stop/",
            {"energy_kwh": energy},
            format="json",
        )

    def test_negative_energy_rejected(self, in_progress_session):
        resp = self._stop(in_progress_session, "-5")
        assert resp.status_code == 400
        in_progress_session.refresh_from_db()
        assert in_progress_session.status == "in_progress"

    def test_non_numeric_rejected(self, in_progress_session):
        resp = self._stop(in_progress_session, "abc")
        assert resp.status_code == 400

    def test_excessive_energy_rejected(self, in_progress_session):
        resp = self._stop(in_progress_session, "99999")
        assert resp.status_code == 400

    def test_valid_string_energy_accepted(self, in_progress_session):
        resp = self._stop(in_progress_session, "12.5")
        assert resp.status_code == 200
        in_progress_session.refresh_from_db()
        assert in_progress_session.status == "completed"
