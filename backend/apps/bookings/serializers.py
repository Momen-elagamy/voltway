from rest_framework import serializers

from apps.bookings.models import Booking


class BookingSerializer(serializers.ModelSerializer):
    driver_email = serializers.CharField(source="driver.email", read_only=True)
    station_name = serializers.CharField(source="station.name", read_only=True)
    connector_type = serializers.CharField(source="connector.connector_type", read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id", "station", "station_name", "connector", "connector_type",
            "driver", "driver_email", "vehicle", "start_time", "end_time",
            "status", "energy_delivered_kwh", "total_cost", "notes",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class BookingCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ['id', 'station', 'connector', 'vehicle', 'start_time', 'notes']
        read_only_fields = ['id']

    def validate(self, attrs):
        connector = attrs.get('connector')
        station = attrs.get('station')
        if connector and station and connector.station_id != station.id:
            raise serializers.ValidationError({'connector': 'Connector does not belong to this station.'})
        return attrs
