from django.contrib.auth import get_user_model
from django.test import TestCase
from apps.accounts.models import UserProfile, UserRole

User = get_user_model()


class UserModelTest(TestCase):
    def test_create_user(self):
        user = User.objects.create_user(
            email="test@example.com",
            password="testpass123",
        )
        self.assertEqual(user.email, "test@example.com")
        self.assertTrue(user.check_password("testpass123"))
        self.assertEqual(user.role, UserRole.CUSTOMER)
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_staff)

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            email="admin@example.com",
            password="adminpass123",
        )
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.role, UserRole.ADMIN)

    def test_email_is_username_field(self):
        self.assertEqual(User.USERNAME_FIELD, "email")

    def test_no_username_field(self):
        user = User(email="test@example.com", password="testpass123")
        self.assertFalse(hasattr(user, "username") and user.username)

    def test_email_uniqueness(self):
        User.objects.create_user(email="unique@example.com", password="pass123")
        with self.assertRaises(Exception):
            User.objects.create_user(email="unique@example.com", password="pass456")

    def test_password_is_hashed(self):
        user = User.objects.create_user(email="hash@example.com", password="mypassword")
        self.assertFalse(user.password.startswith("mypassword"))
        self.assertTrue(user.check_password("mypassword"))

    def test_user_str(self):
        user = User.objects.create_user(email="str@example.com", password="pass")
        self.assertEqual(str(user), "str@example.com")

    def test_role_choices(self):
        self.assertEqual(UserRole.CUSTOMER, "customer")
        self.assertEqual(UserRole.STATION_OWNER, "station_owner")
        self.assertEqual(UserRole.FLEET_MANAGER, "fleet_manager")
        self.assertEqual(UserRole.ADMIN, "admin")


class UserProfileTest(TestCase):
    def test_profile_created_on_user_creation(self):
        user = User.objects.create_user(email="profile@example.com", password="pass123")
        self.assertTrue(UserProfile.objects.filter(user=user).exists())

    def test_profile_str(self):
        user = User.objects.create_user(email="strprofile@example.com", password="pass123")
        profile = user.profile
        self.assertEqual(str(profile), "Profile of strprofile@example.com")

    def test_profile_default_values(self):
        user = User.objects.create_user(email="defaults@example.com", password="pass123")
        profile = user.profile
        self.assertEqual(profile.preferred_language, "en")
        self.assertEqual(profile.timezone, "UTC")
        self.assertFalse(bool(profile.avatar))
        self.assertIsNone(profile.date_of_birth)
