from rest_framework import serializers

from apps.payouts.models import Payout


class PayoutSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payout
        fields = [
            "id", "owner", "amount", "status", "payment_method",
            "transaction_ref", "notes", "processed_at",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]
