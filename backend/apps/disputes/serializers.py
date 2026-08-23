from rest_framework import serializers

from apps.disputes.models import Dispute


class DisputeSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)
    assigned_to_email = serializers.CharField(
        source="assigned_to.email", read_only=True, default=None
    )

    class Meta:
        model = Dispute
        fields = [
            "id", "user", "user_email", "dispute_type", "status",
            "subject", "description", "booking", "charging_session",
            "payment", "assigned_to", "assigned_to_email",
            "resolution", "refund_amount",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class DisputeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Dispute
        fields = [
            "id", "dispute_type", "subject", "description",
            "booking", "charging_session", "payment",
        ]
        read_only_fields = ["id"]
