from rest_framework import serializers

from apps.payments.models import Payment, TransactionRecord


class TransactionRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = TransactionRecord
        fields = [
            "id", "payment", "type", "amount", "description", "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class PaymentSerializer(serializers.ModelSerializer):
    transactions = TransactionRecordSerializer(many=True, read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id", "user", "user_email", "booking", "charging_session",
            "amount", "platform_fee", "owner_payout", "status", "method",
            "transaction_id", "transactions", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class PaymentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id", "booking", "charging_session", "amount", "method",
        ]
        read_only_fields = ["id"]
