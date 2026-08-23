from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.vehicles.models import ConnectorType, Vehicle

User = get_user_model()


class VehicleCRUDTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="vehicleuser@example.com",
            password="testpass123",
        )
        login_response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "vehicleuser@example.com", "password": "testpass123"},
            format="json",
        )
        self.token = login_response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_create_vehicle(self):
        data = {
            "make": "Tesla",
            "model_name": "Model 3",
            "year": 2024,
            "battery_capacity": "75.00",
            "license_plate": "ABC-1234",
            "connector_type": ConnectorType.CCS,
        }
        response = self.client.post("/api/v1/vehicles/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["make"], "Tesla")
        self.assertEqual(response.data["license_plate"], "ABC-1234")

    def test_list_own_vehicles(self):
        Vehicle.objects.create(
            owner=self.user,
            make="BMW",
            model_name="iX3",
            year=2023,
            battery_capacity="74.00",
            license_plate="OWN-001",
            connector_type=ConnectorType.CCS,
        )
        response = self.client.get("/api/v1/vehicles/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_cannot_access_other_users_vehicle(self):
        other_user = User.objects.create_user(
            email="other@example.com",
            password="testpass123",
        )
        vehicle = Vehicle.objects.create(
            owner=other_user,
            make="Audi",
            model_name="e-tron",
            year=2023,
            battery_capacity="95.00",
            license_plate="OTH-001",
            connector_type=ConnectorType.CCS,
        )
        response = self.client.get(f"/api/v1/vehicles/{vehicle.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_unauthenticated_cannot_access(self):
        self.client.credentials()
        response = self.client.get("/api/v1/vehicles/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_owner_set_from_request(self):
        other_user = User.objects.create_user(
            email="hacker@example.com",
            password="testpass123",
        )
        data = {
            "make": "Toyota",
            "model_name": "bZ4X",
            "year": 2024,
            "battery_capacity": "71.40",
            "license_plate": "HACK-001",
            "connector_type": ConnectorType.CHADEMO,
        }
        response = self.client.post("/api/v1/vehicles/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        vehicle = Vehicle.objects.get(license_plate="HACK-001")
        self.assertEqual(vehicle.owner, self.user)
        self.assertNotEqual(vehicle.owner, other_user)

    def test_update_vehicle(self):
        vehicle = Vehicle.objects.create(
            owner=self.user,
            make="Nissan",
            model_name="Leaf",
            year=2023,
            battery_capacity="62.00",
            license_plate="UPD-001",
            connector_type=ConnectorType.CHADEMO,
        )
        data = {"make": "Nissan", "model_name": "Leaf Plus"}
        response = self.client.patch(f"/api/v1/vehicles/{vehicle.id}/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["model_name"], "Leaf Plus")

    def test_delete_vehicle(self):
        vehicle = Vehicle.objects.create(
            owner=self.user,
            make="Hyundai",
            model_name="Ioniq 5",
            year=2024,
            battery_capacity="77.40",
            license_plate="DEL-001",
            connector_type=ConnectorType.CCS,
        )
        response = self.client.delete(f"/api/v1/vehicles/{vehicle.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Vehicle.objects.filter(id=vehicle.id).exists())
