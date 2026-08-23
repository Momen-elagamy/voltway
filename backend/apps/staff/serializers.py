from rest_framework import serializers

from apps.staff.models import StationStaff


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
