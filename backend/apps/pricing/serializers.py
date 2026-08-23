from rest_framework import serializers

from apps.pricing.models import OperatingHours, PricingRule


class PricingRuleSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source="station.name", read_only=True)

    class Meta:
        model = PricingRule
        fields = [
            "id", "station", "station_name", "name", "pricing_type",
            "price_per_kwh", "idle_fee_per_minute", "session_fee",
            "is_active", "priority", "valid_from", "valid_to",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class OperatingHoursSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source="station.name", read_only=True)

    class Meta:
        model = OperatingHours
        fields = [
            "id", "station", "station_name", "day_of_week",
            "open_time", "close_time", "is_closed",
            "peak_start", "peak_end",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
