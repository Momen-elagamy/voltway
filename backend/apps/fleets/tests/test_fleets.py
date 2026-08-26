import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.fleets.models import Fleet, FleetMember, FleetVehicle
from apps.vehicles.models import Vehicle, ConnectorType

User = get_user_model()


@pytest.fixture
def fleet_owner(db):
    return User.objects.create_user(
        email="fleetowner@example.com", password="testpass123",
        role="fleet_manager",
    )


@pytest.fixture
def vehicle(db, fleet_owner):
    return Vehicle.objects.create(
        owner=fleet_owner, make="Tesla", model_name="Model 3",
        year=2024, battery_capacity=75.0,
        license_plate="FLEET-001", connector_type=ConnectorType.CCS,
    )


@pytest.fixture
def fleet(db, fleet_owner):
    return Fleet.objects.create(
        owner=fleet_owner, name="Test Fleet",
        description="Test fleet description",
    )


class TestFleetAPI:
    @pytest.fixture
    def api(self, fleet_owner):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)
        client = APIClient()
        refresh = RefreshToken.for_user(fleet_owner)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
        return client

    def test_create_fleet(self, api):
        resp = api.post("/api/v1/fleets/", {
            "name": "My Fleet",
            "description": "Fleet description",
        }, format="json")
        assert resp.status_code == 201
        assert resp.data["name"] == "My Fleet"

    def test_list_fleets(self, api, fleet):
        resp = api.get("/api/v1/fleets/")
        assert resp.status_code == 200

    def test_create_fleet_member(self, api, fleet, db):
        member = User.objects.create_user(
            email="member@example.com", password="testpass123",
        )
        resp = api.post("/api/v1/fleets/members/", {
            "fleet": fleet.id,
            "user": member.id,
            "role": "operator",
        }, format="json")
        assert resp.status_code == 201

    def test_create_fleet_vehicle(self, api, fleet, vehicle):
        resp = api.post("/api/v1/fleets/vehicles/", {
            "fleet": fleet.id,
            "vehicle": vehicle.id,
        }, format="json")
        assert resp.status_code == 201

    def test_fleet_vehicle_count(self, api, fleet, vehicle):
        FleetVehicle.objects.create(fleet=fleet, vehicle=vehicle)
        resp = api.get(f"/api/v1/fleets/{fleet.id}/")
        assert resp.status_code == 200
        assert resp.data["vehicle_count"] == 1
