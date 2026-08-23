from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.accounts.models import OwnerApplication, UserProfile, UserRole

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["email", "password", "password_confirm", "first_name", "last_name"]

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
            "date_joined",
            "updated_at",
            "profile",
            "onboarding_status",
        ]
        read_only_fields = ["id", "role", "date_joined", "updated_at"]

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

    class Meta:
        model = User
        fields = ["email", "password", "password_confirm", "first_name", "last_name", "phone_number"]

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
        try:
            return obj.owner_application.status
        except OwnerApplication.DoesNotExist:
            return None

    def get_station_count(self, obj):
        if obj.role != 'station_owner':
            return None
        return obj.stations.count()
