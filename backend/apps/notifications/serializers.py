from rest_framework import serializers

from apps.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id", "notification_type", "title", "message", "is_read",
            "related_booking", "related_station", "related_session",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class NotificationCreateSerializer(serializers.ModelSerializer):
    recipient_email = serializers.CharField(
        source="recipient.email", read_only=True, default=None
    )

    class Meta:
        model = Notification
        fields = [
            "id", "recipient", "recipient_email", "notification_type", "title", "message",
            "related_booking", "related_station", "related_session", "is_read", "created_at",
        ]
        read_only_fields = ["id", "recipient_email", "created_at"]


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    muted_types = serializers.ListField(
        child=serializers.CharField(), required=False, default=list
    )

    class Meta:
        model = NotificationPreference
        fields = ["muted_types", "updated_at"]
        read_only_fields = ["updated_at"]

    def validate_muted_types(self, value):
        from apps.notifications.models import NotificationType

        valid = set(NotificationType.values)
        unknown = [v for v in value if v not in valid]
        if unknown:
            raise serializers.ValidationError(
                f"Unknown notification types: {', '.join(sorted(unknown))}"
            )
        return value


class NotificationTemplateSerializer(serializers.ModelSerializer):
    updated_by_email = serializers.CharField(
        source="updated_by.email", read_only=True, default=None
    )

    class Meta:
        model = NotificationTemplate
        fields = [
            "id", "key", "title", "message", "is_active",
            "updated_by_email", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "updated_by_email", "created_at", "updated_at"]