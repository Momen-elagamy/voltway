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

    def validate_fleet(self, fleet):
        user = self.context["request"].user
        if fleet.owner_id != user.pk:
            raise serializers.ValidationError("You do not own this fleet.")
        return fleet

    def validate_vehicle(self, vehicle):
        user = self.context["request"].user
        if vehicle.owner_id != user.pk:
            raise serializers.ValidationError("You can only add vehicles you own to a fleet.")
        return vehicle


class FleetMemberSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = FleetMember
        fields = [
            "id", "fleet", "user", "user_email", "role", "joined_at",
        ]
        read_only_fields = ["id", "joined_at"]

    def validate_fleet(self, fleet):
        user = self.context["request"].user
        if fleet.owner_id != user.pk:
            raise serializers.ValidationError("You do not own this fleet.")
        return fleet

    def validate_role(self, role):
        valid = {choice for choice, _ in FleetMember.MemberRole.choices}
        if role not in valid:
            raise serializers.ValidationError(f"Role must be one of: {', '.join(sorted(valid))}.")
        return role


class FleetSerializer(serializers.ModelSerializer):
    vehicle_count = serializers.IntegerField(read_only=True, default=0)
    member_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Fleet
        fields = [
            "id", "owner", "name", "description",
            "vehicle_count", "member_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]
