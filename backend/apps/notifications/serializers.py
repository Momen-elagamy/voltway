from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id", "recipient", "notification_type", "title", "message",
            "is_read", "related_booking", "related_station", "related_session",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class NotificationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id", "recipient", "notification_type", "title", "message",
            "related_booking", "related_station", "related_session",
        ]
        read_only_fields = ["id"]
