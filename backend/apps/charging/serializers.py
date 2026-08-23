from rest_framework import serializers

from apps.charging.models import ChargingSession


class ChargingSessionSerializer(serializers.ModelSerializer):
    driver_email = serializers.CharField(source="driver.email", read_only=True)
    station_name = serializers.CharField(source="station.name", read_only=True)
    connector_type = serializers.CharField(source="connector.connector_type", read_only=True)
    duration_minutes = serializers.IntegerField(read_only=True)

    class Meta:
        model = ChargingSession
        fields = [
            "id", "booking", "station", "station_name", "connector",
            "connector_type", "driver", "driver_email", "vehicle",
            "status", "start_time", "end_time", "energy_delivered_kwh",
            "total_cost", "session_fee", "idle_fee", "duration_minutes",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
