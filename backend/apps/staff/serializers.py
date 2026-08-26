from rest_framework import serializers

from apps.staff.models import StationStaff, StaffPermission

VALID_STAFF_PERMISSIONS = {choice for choice, _ in StaffPermission.choices}


class StationStaffSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)
    user_name = serializers.SerializerMethodField()
    station_name = serializers.CharField(source="station.name", read_only=True)

    class Meta:
        model = StationStaff
        fields = [
            "id", "station", "station_name", "user", "user_email", "user_name",
            "role", "permissions", "is_active",
            "joined_at", "updated_at",
        ]
        read_only_fields = ["id", "joined_at", "updated_at"]

    def get_user_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.email

    def validate_permissions(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("permissions must be a list of permission strings.")
        invalid = [perm for perm in value if perm not in VALID_STAFF_PERMISSIONS]
        if invalid:
            raise serializers.ValidationError(
                f"Unknown permissions: {', '.join(sorted(invalid))}. "
                f"Valid permissions: {', '.join(sorted(VALID_STAFF_PERMISSIONS))}."
            )
        return value
