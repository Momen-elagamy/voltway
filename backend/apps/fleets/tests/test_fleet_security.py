import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.fleets.models import Fleet
from apps.fleets.models import FleetMember, FleetVehicle
from apps.vehicles.models import Vehicle

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def owner_a(db):
    return User.objects.create_user(email="fa@example.com", password="testpass123")


@pytest.fixture
def owner_b(db):
    return User.objects.create_user(email="fb@example.com", password="testpass123")


@pytest.fixture
def fleet_a(owner_a):
    return Fleet.objects.create(owner=owner_a, name="Fleet A")


@pytest.fixture
def vehicle_b(owner_b):
    return Vehicle.objects.create(
        owner=owner_b, make="Tesla", model_name="Model 3",
        year=2023, battery_capacity="60.00",
        license_plate="XYZ-889", connector_type="ccs",
    )


def _api(user):
    from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")
    return client


class TestFleetSecurity:
    def test_cannot_add_member_to_foreign_fleet(self, owner_b, fleet_a):
        resp = _api(owner_b).post("/api/v1/fleets/members/", {
            "fleet": fleet_a.id,
            "user": owner_b.id,
            "role": "manager",
        }, format="json")
        assert resp.status_code == 400
        assert not FleetMember.objects.filter(fleet=fleet_a).exists()

    def test_cannot_attach_foreign_vehicle_to_fleet(self, owner_a, fleet_a, vehicle_b):
        resp = _api(owner_a).post("/api/v1/fleets/vehicles/", {
            "fleet": fleet_a.id,
            "vehicle": vehicle_b.id,
        }, format="json")
        assert resp.status_code == 400
        assert not FleetVehicle.objects.filter(fleet=fleet_a).exists()

    def test_viewer_member_cannot_update_fleet(self, owner_a, owner_b, fleet_a):
        FleetMember.objects.create(fleet=fleet_a, user=owner_b, role="viewer")
        resp = _api(owner_b).patch(
            f"/api/v1/fleets/{fleet_a.id}/",
            {"name": "Hijacked"},
            format="json",
        )
        assert resp.status_code == 403
        fleet_a.refresh_from_db()
        assert fleet_a.name == "Fleet A"

    def test_manager_can_update_fleet(self, owner_a, owner_b, fleet_a):
        FleetMember.objects.create(fleet=fleet_a, user=owner_b, role="manager")
        resp = _api(owner_b).patch(
            f"/api/v1/fleets/{fleet_a.id}/",
            {"name": "Renamed"},
            format="json",
        )
        assert resp.status_code == 200
        fleet_a.refresh_from_db()
        assert fleet_a.name == "Renamed"

    def test_non_owner_cannot_delete_fleet(self, owner_b, fleet_a):
        resp = _api(owner_b).delete(f"/api/v1/fleets/{fleet_a.id}/")
        # 404 (not 403): unrelated users must not learn the fleet exists.
        assert resp.status_code == 404
        assert Fleet.objects.filter(pk=fleet_a.pk).exists()

    def test_viewer_member_cannot_update_fleet(self, owner_a, owner_b, fleet_a):
        FleetMember.objects.create(fleet=fleet_a, user=owner_b, role="viewer")
        resp = _api(owner_b).patch(
            f"/api/v1/fleets/{fleet_a.id}/",
            {"name": "Hijacked"},
            format="json",
        )
        assert resp.status_code == 403
        fleet_a.refresh_from_db()
        assert fleet_a.name == "Fleet A"

    def test_manager_can_update_fleet(self, owner_a, owner_b, fleet_a):
        FleetMember.objects.create(fleet=fleet_a, user=owner_b, role="manager")
        resp = _api(owner_b).patch(
            f"/api/v1/fleets/{fleet_a.id}/",
            {"name": "Renamed"},
            format="json",
        )
        assert resp.status_code == 200
        fleet_a.refresh_from_db()
        assert fleet_a.name == "Renamed"

    def test_invalid_role_rejected(self, owner_a, owner_b, fleet_a):
        resp = _api(owner_a).post("/api/v1/fleets/members/", {
            "fleet": fleet_a.id,
            "user": owner_b.id,
            "role": "superadmin",
        }, format="json")
        assert resp.status_code == 400
