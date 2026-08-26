import logging
from decimal import Decimal, InvalidOperation

from rest_framework import serializers

from apps.disputes.models import Dispute, DisputeMessage

logger = logging.getLogger("voltway.disputes")


class DisputeSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)
    assigned_to_email = serializers.CharField(
        source="assigned_to.email", read_only=True, default=None
    )
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = Dispute
        fields = [
            "id", "user", "user_email", "dispute_type", "status",
            "subject", "description", "booking", "charging_session",
            "payment", "assigned_to", "assigned_to_email",
            "resolution", "refund_amount", "message_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_message_count(self, obj):
        count = getattr(obj, "message_count_annotated", None)
        if count is not None:
            return count
        return obj.messages.count()


class DisputeMessageSerializer(serializers.ModelSerializer):
    sender_email = serializers.CharField(source="sender.email", read_only=True)

    class Meta:
        model = DisputeMessage
        fields = [
            "id", "dispute", "sender", "sender_email",
            "is_staff", "body", "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class DisputeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Dispute
        fields = [
            "id", "dispute_type", "subject", "description",
            "booking", "charging_session", "payment",
        ]
        read_only_fields = ["id"]

    def _validate_ownership(self, attrs, user):
        """A customer may only open disputes about their own objects."""
        booking = attrs.get("booking")
        if booking is not None and booking.driver_id != user.pk:
            raise serializers.ValidationError({"booking": "You can only dispute your own bookings."})

        session = attrs.get("charging_session")
        if session is not None and session.driver_id != user.pk:
            raise serializers.ValidationError({"charging_session": "You can only dispute your own charging sessions."})

        payment = attrs.get("payment")
        if payment is not None and payment.user_id != user.pk:
            raise serializers.ValidationError({"payment": "You can only dispute your own payments."})

        return attrs

    def validate(self, attrs):
        return self._validate_ownership(attrs, self.context["request"].user)
