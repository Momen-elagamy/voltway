from rest_framework import serializers

from apps.fleets.models import Fleet, FleetMember, FleetVehicle


class FleetVehicleSerializer(serializers.ModelSerializer):
    vehicle_make = serializers.CharField(source="vehicle.make", read_only=True)
    vehicle_model = serializers.CharField(source="vehicle.model_name", read_only=True)
    license_plate = serializers.CharField(source="vehicle.license_plate", read_only=True)

    class Meta:
        model = FleetVehicle
        fields = [
            "id", "fleet", "vehicle", "vehicle_make", "vehicle_model",
            "license_plate", "added_at",
        ]
        read_only_fields = ["id", "added_at"]


class FleetMemberSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = FleetMember
        fields = [
            "id", "fleet", "user", "user_email", "role", "joined_at",
        ]
        read_only_fields = ["id", "joined_at"]


class FleetSerializer(serializers.ModelSerializer):
    vehicle_count = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Fleet
        fields = [
            "id", "owner", "name", "description",
            "vehicle_count", "member_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]

    def get_vehicle_count(self, obj):
        return obj.fleet_vehicles.count()

    def get_member_count(self, obj):
        return obj.members.count()
