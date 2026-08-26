import pytest
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.charging.models import ChargingSession, SessionStatus
from apps.charging.services import start_session, stop_session, fail_session
from apps.stations.models import Station, StationStatus, Connector, ConnectorStatus

User = get_user_model()


@pytest.fixture
def driver(db):
    return User.objects.create_user(
        email="driver@example.com", password="testpass123",
        first_name="Driver", last_name="User",
    )


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="owner@example.com", password="testpass123",
        role="station_owner", first_name="Owner", last_name="User",
    )


@pytest.fixture
def station(owner):
    return Station.objects.create(
        owner=owner, name="Test Station", address="123 Main St",
        city="Austin", latitude=30.2672, longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def connector(station):
    return Connector.objects.create(
        station=station, connector_type="ccs", power_kw=150,
        price_per_kwh=Decimal("0.2500"), status=ConnectorStatus.AVAILABLE,
    )


class TestChargingServices:
    def test_start_session(self, driver, station, connector):
        session = start_session(
            driver=driver, station_id=station.id,
            connector_id=connector.id,
        )
        assert session.status == SessionStatus.IN_PROGRESS
        assert session.start_time is not None
        connector.refresh_from_db()
        assert connector.status == ConnectorStatus.OCCUPIED

    def test_start_session_unavailable(self, driver, station, connector):
        connector.status = ConnectorStatus.OCCUPIED
        connector.save()
        with pytest.raises(ValueError, match="not available"):
            start_session(
                driver=driver, station_id=station.id,
                connector_id=connector.id,
            )

    def test_stop_session(self, driver, station, connector):
        session = start_session(
            driver=driver, station_id=station.id,
            connector_id=connector.id,
        )
        completed = stop_session(session.id, energy_kwh=Decimal("25.50"))
        assert completed.status == SessionStatus.COMPLETED
        assert completed.energy_delivered_kwh == Decimal("25.50")
        assert completed.end_time is not None
        connector.refresh_from_db()
        assert connector.status == ConnectorStatus.AVAILABLE

    def test_stop_session_not_in_progress(self, driver, station, connector):
        session = start_session(
            driver=driver, station_id=station.id,
            connector_id=connector.id,
        )
        stop_session(session.id, energy_kwh=Decimal("10.00"))
        with pytest.raises(ValueError, match="not in progress"):
            stop_session(session.id, energy_kwh=Decimal("5.00"))

    def test_fail_session(self, driver, station, connector):
        session = start_session(
            driver=driver, station_id=station.id,
            connector_id=connector.id,
        )
        failed = fail_session(session.id)
        assert failed.status == SessionStatus.FAILED
        connector.refresh_from_db()
        assert connector.status == ConnectorStatus.AVAILABLE


class TestChargingSessionAPI:
    @pytest.fixture
    def api(self, driver):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(driver)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    def test_list_sessions(self, api, station, connector, driver):
        start_session(
            driver=driver, station_id=station.id,
            connector_id=connector.id,
        )
        resp = api.get("/api/v1/charging/my/")
        assert resp.status_code == 200

    def test_start_session_api(self, api, station, connector):
        resp = api.post("/api/v1/charging/manage/start/", {
            "station_id": station.id,
            "connector_id": connector.id,
        }, format="json")
        assert resp.status_code == 201
        assert resp.data["status"] == "in_progress"

    def test_start_session_api_unavailable(self, api, station, connector):
        connector.status = ConnectorStatus.OCCUPIED
        connector.save()
        resp = api.post("/api/v1/charging/manage/start/", {
            "station_id": station.id,
            "connector_id": connector.id,
        }, format="json")
        assert resp.status_code == 400

    def test_start_session_missing_fields(self, api):
        resp = api.post("/api/v1/charging/manage/start/", {}, format="json")
        assert resp.status_code == 400
