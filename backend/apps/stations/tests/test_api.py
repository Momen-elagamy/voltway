from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.stations.models import Connector, ConnectorStatus, ConnectorType, Station, StationStatus

User = get_user_model()


class StationListTest(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email="stationowner@example.com",
            password="testpass123",
            role="station_owner",
        )
        self.station = Station.objects.create(
            owner=self.owner,
            name="Test Station",
            description="A test charging station",
            address="123 Main St",
            city="Springfield",
            latitude=Decimal("39.781700"),
            longitude=Decimal("-89.650100"),
            status=StationStatus.ACTIVE,
        )
        Connector.objects.create(
            station=self.station,
            connector_type=ConnectorType.CCS,
            power_kw=Decimal("150.00"),
            price_per_kwh=Decimal("0.3500"),
            status=ConnectorStatus.AVAILABLE,
        )

    def test_public_station_list(self):
        response = self.client.get("/api/v1/stations/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_public_station_detail(self):
        response = self.client.get(f"/api/v1/stations/{self.station.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "Test Station")
        self.assertIn("connectors", response.data)

    def test_filter_by_city(self):
        response = self.client.get("/api/v1/stations/?city=Springfield")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_filter_by_status(self):
        response = self.client.get("/api/v1/stations/?status=active")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_search_stations(self):
        response = self.client.get("/api/v1/stations/?search=Test")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)


class StationPermissionTest(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            email="customer@example.com",
            password="testpass123",
            role="customer",
        )
        self.owner = User.objects.create_user(
            email="owner2@example.com",
            password="testpass123",
            role="station_owner",
        )
        self.station = Station.objects.create(
            owner=self.owner,
            name="Owner Station",
            address="456 Oak Ave",
            city="Portland",
            latitude=Decimal("45.515200"),
            longitude=Decimal("-122.678400"),
        )

    def test_customer_cannot_create_station(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self._get_token(self.customer)}")
        data = {
            "name": "Unauthorized Station",
            "address": "789 Pine St",
            "city": "Seattle",
            "latitude": "47.606200",
            "longitude": "-122.332100",
        }
        response = self.client.post("/api/v1/stations/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_station_owner_can_create_station(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self._get_token(self.owner)}")
        data = {
            "name": "New Station",
            "address": "321 Elm St",
            "city": "Denver",
            "latitude": "39.739200",
            "longitude": "-104.990300",
        }
        response = self.client.post("/api/v1/stations/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_unauthenticated_can_read(self):
        response = self.client.get("/api/v1/stations/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_unauthenticated_cannot_create(self):
        data = {
            "name": "No Auth Station",
            "address": "111 No St",
            "city": "Nowhere",
            "latitude": "0.000000",
            "longitude": "0.000000",
        }
        response = self.client.post("/api/v1/stations/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def _get_token(self, user):
        from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

        return str(RefreshToken.for_user(user).access_token)
