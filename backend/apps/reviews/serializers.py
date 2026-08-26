from rest_framework import serializers

from apps.reviews.models import Review


def _mask_email(email):
    """Mask an email for public display: jane.doe@gmail.com -> j***@gmail.com"""
    if not email or "@" not in email:
        return "anonymous"
    local, domain = email.split("@", 1)
    if not local:
        return f"***@{domain}"
    return f"{local[0]}***@{domain}"


class ReviewSerializer(serializers.ModelSerializer):
    driver_email = serializers.SerializerMethodField()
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
            "id", "driver", "station", "charging_session",
            "owner_response", "owner_responded_at", "created_at", "updated_at",
        ]

    def get_driver_email(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        full_email = obj.driver.email
        # Full email only for the review author, the owning station's owner and staff.
        if user is not None and user.is_authenticated and (
            user.pk == obj.driver_id
            or user.role == "admin"
            or (user.role == "station_owner" and obj.station.owner_id == user.pk)
        ):
            return full_email
        return _mask_email(full_email)


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "station", "charging_session", "rating", "title", "comment"]

    def validate_charging_session(self, charging_session):
        user = self.context["request"].user
        if charging_session is not None and charging_session.driver_id != user.pk:
            raise serializers.ValidationError(
                "You can only review your own charging sessions."
            )
        return charging_session

    def validate(self, attrs):
        station = attrs.get("station")
        charging_session = attrs.get("charging_session")
        if station is None and charging_session is None:
            raise serializers.ValidationError(
                {"detail": "A station or charging session is required."}
            )
        if (
            station is not None
            and charging_session is not None
            and charging_session.station_id != station.id
        ):
            raise serializers.ValidationError(
                {"charging_session": "Session does not belong to this station."}
            )
        return attrs
