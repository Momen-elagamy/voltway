import re

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.accounts.models import OwnerApplication, UserProfile

User = get_user_model()

PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-()]{5,19}$")

# Roles a public registration endpoint is allowed to assign. Admin accounts are
# only ever created internally (createsuperuser / admin panel) — never here.
PUBLIC_REGISTRATION_ROLES = {"customer", "station_owner"}


def validate_phone_number(value):
    """Optional phone field: empty is fine, garbage is not."""
    if not value:
        return value
    if not PHONE_RE.match(value.strip()):
        raise serializers.ValidationError(
            "Enter a valid phone number (digits, spaces, dashes or parentheses, optionally starting with +)."
        )
    return value.strip()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    phone_number = serializers.CharField(required=False, allow_blank=True, validators=[validate_phone_number])

    class Meta:
        model = User
        fields = ["email", "password", "password_confirm", "first_name", "last_name", "phone_number"]

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists. Try signing in instead."
            )
        return email

    def validate_first_name(self, value):
        return (value or "").strip()

    def validate_last_name(self, value):
        return (value or "").strip()

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "avatar",
            "date_of_birth",
            "preferred_language",
            "timezone",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    onboarding_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone_number",
            "role",
            "email_verified",
            "totp_enabled",
            "date_joined",
            "updated_at",
            "profile",
            "onboarding_status",
        ]
        read_only_fields = [
            "id", "role", "email_verified", "totp_enabled",
            "date_joined", "updated_at",
        ]

    def get_onboarding_status(self, obj):
        if obj.role != "station_owner":
            return None
        try:
            return obj.owner_application.status
        except OwnerApplication.DoesNotExist:
            return None


class OwnerRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    phone_number = serializers.CharField(required=False, allow_blank=True, validators=[validate_phone_number])

    class Meta:
        model = User
        fields = ["email", "password", "password_confirm", "first_name", "last_name", "phone_number"]

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists. Try signing in instead."
            )
        return email

    def validate_first_name(self, value):
        return (value or "").strip()

    def validate_last_name(self, value):
        return (value or "").strip()

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        user = User.objects.create_user(
            password=password, role="station_owner", **validated_data
        )
        return user


class OwnerApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = OwnerApplication
        fields = [
            "id",
            "business_name",
            "business_type",
            "business_phone",
            "business_address",
            "business_city",
            "business_registration_number",
            "status",
            "rejection_reason",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "rejection_reason",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]


class OwnerApplicationAdminSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = OwnerApplication
        fields = [
            "id",
            "user",
            "user_email",
            "business_name",
            "business_type",
            "business_phone",
            "business_address",
            "business_city",
            "business_registration_number",
            "status",
            "rejection_reason",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "user", "reviewed_at", "created_at", "updated_at"]


class AdminUserSerializer(serializers.ModelSerializer):
    onboarding_status = serializers.SerializerMethodField()
    station_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone_number',
            'role', 'is_active', 'date_joined', 'updated_at',
            'onboarding_status', 'station_count',
        ]
        read_only_fields = ['id', 'date_joined', 'updated_at']

    def get_onboarding_status(self, obj):
        if obj.role != 'station_owner':
            return None
        application = getattr(obj, 'owner_application', None)
        return application.status if application else None

    def get_station_count(self, obj):
        if obj.role != 'station_owner':
            return None
        count = getattr(obj, 'station_count_annotated', None)
        if count is not None:
            return count
        return obj.stations.count()


# ---- Security: password + 2FA ----


class PasswordForgotSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetSerializer(serializers.Serializer):
    uid = serializers.IntegerField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(write_only=True)

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError(
                {"new_password_confirm": "Passwords do not match."}
            )
        return attrs


class TwoFactorSetupSerializer(serializers.Serializer):
    """No input: generates (or regenerates) a pending TOTP secret."""


class TwoFactorActivateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=10)


class TwoFactorDisableSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True)
    code = serializers.CharField(max_length=10)
