from rest_framework import serializers

from apps.reviews.models import Review


class ReviewSerializer(serializers.ModelSerializer):
    driver_email = serializers.CharField(source="driver.email", read_only=True)
    station_name = serializers.CharField(source="station.name", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id", "station", "station_name", "driver", "driver_email",
            "charging_session", "rating", "title", "comment",
            "owner_response", "owner_responded_at",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "owner_response", "owner_responded_at", "created_at", "updated_at",
        ]
