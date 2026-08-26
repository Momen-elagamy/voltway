from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.authentication import VoltWayRefreshToken as RefreshToken  # noqa: E501 (pwd-claim aware)

User = get_user_model()


class RegisterTest(APITestCase):
    def test_register_success(self):
        data = {
            "email": "newuser@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
            "first_name": "New",
            "last_name": "User",
        }
        response = self.client.post("/api/v1/auth/register/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("user", response.data)
        self.assertIn("tokens", response.data)
        self.assertEqual(response.data["user"]["email"], "newuser@example.com")
        self.assertNotIn("password", response.data["user"])

    def test_register_duplicate_email(self):
        User.objects.create_user(email="dup@example.com", password="pass123")
        data = {
            "email": "dup@example.com",
            "password": "StrongPass123!",
            "password_confirm": "StrongPass123!",
        }
        response = self.client.post("/api/v1/auth/register/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_password_mismatch(self):
        data = {
            "email": "mismatch@example.com",
            "password": "StrongPass123!",
            "password_confirm": "DifferentPass456!",
        }
        response = self.client.post("/api/v1/auth/register/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class LoginTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="login@example.com",
            password="testpass123",
        )

    def test_login_success(self):
        data = {"email": "login@example.com", "password": "testpass123"}
        response = self.client.post("/api/v1/auth/login/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_invalid_credentials(self):
        data = {"email": "login@example.com", "password": "wrongpassword"}
        response = self.client.post("/api/v1/auth/login/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_nonexistent_user(self):
        data = {"email": "nonexistent@example.com", "password": "pass123"}
        response = self.client.post("/api/v1/auth/login/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class TokenRefreshTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="refresh@example.com",
            password="testpass123",
        )
        login_response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "refresh@example.com", "password": "testpass123"},
            format="json",
        )
        self.refresh_token = login_response.data["refresh"]

    def test_refresh_token(self):
        data = {"refresh": self.refresh_token}
        response = self.client.post("/api/v1/auth/token/refresh/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)


class CurrentUserTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="me@example.com",
            password="testpass123",
            first_name="Me",
            last_name="User",
        )
        login_response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "me@example.com", "password": "testpass123"},
            format="json",
        )
        self.token = login_response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_get_current_user(self):
        response = self.client.get("/api/v1/auth/me/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "me@example.com")
        self.assertEqual(response.data["first_name"], "Me")

    def test_update_current_user(self):
        data = {"first_name": "Updated"}
        response = self.client.patch("/api/v1/auth/me/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["first_name"], "Updated")

    def test_unauthenticated_access(self):
        self.client.credentials()
        response = self.client.get("/api/v1/auth/me/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_password_not_in_response(self):
        response = self.client.get("/api/v1/auth/me/")
        self.assertNotIn("password", response.data)


class CustomerDashboardPermissionTest(APITestCase):
    def authenticate(self, user):
        refresh = RefreshToken.for_user(user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(refresh.access_token)}")

    def test_customer_can_access_customer_dashboard(self):
        user = User.objects.create_user(email="driver@example.com", password="testpass123")
        self.authenticate(user)

        response = self.client.get("/api/v1/auth/customer/dashboard/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_owner_cannot_access_customer_dashboard(self):
        user = User.objects.create_user(
            email="owner-dashboard@example.com",
            password="testpass123",
            role="station_owner",
        )
        self.authenticate(user)

        response = self.client.get("/api/v1/auth/customer/dashboard/")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_cannot_access_customer_dashboard(self):
        user = User.objects.create_superuser(email="admin-dashboard@example.com", password="testpass123")
        self.authenticate(user)

        response = self.client.get("/api/v1/auth/customer/dashboard/")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
