import logging
from decimal import Decimal

from django.db import transaction
from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.owner.services import get_payout_balance
from apps.payouts.models import Payout, PayoutStatus
from apps.payouts.serializers import PayoutSerializer

logger = logging.getLogger("voltway.payouts")

MAX_PAYOUT_AMOUNT = Decimal("100000.00")


class OwnerPayoutViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = PayoutSerializer
    ordering_fields = ["created_at", "amount", "status"]
    ordering = ["-created_at"]
    throttle_classes = [ScopedRateThrottle]

    def get_throttles(self):
        if self.action == "request_payout":
            self.throttle_scope = "payout_request"
            return [ScopedRateThrottle()]
        return []

    def get_queryset(self):
        return Payout.objects.filter(owner=self.request.user)

    @action(detail=False, methods=["post"], url_path="request")
    def request_payout(self, request):
        amount_str = request.data.get("amount")
        if amount_str is None:
            return Response(
                {"detail": "Amount is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            amount = Decimal(str(amount_str))
        except Exception:
            return Response(
                {"detail": "Invalid amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if amount <= 0:
            return Response(
                {"detail": "Amount must be positive."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if amount > MAX_PAYOUT_AMOUNT:
            return Response(
                {"detail": f"Amount cannot exceed ${MAX_PAYOUT_AMOUNT}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if amount != amount.quantize(Decimal("0.01")):
            return Response(
                {"detail": "Amount supports at most 2 decimal places."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Serialize concurrent payout requests per owner by locking their
        # existing payout rows before recomputing the available balance.
        with transaction.atomic():
            for _ in (
                Payout.objects.select_for_update()
                .filter(owner=request.user)
                .order_by("id")
                .values_list("id", flat=True)
            ):
                pass  # acquire row locks

            balance = get_payout_balance(request.user)
            available = Decimal(balance["available_balance"])

            if amount > available:
                return Response(
                    {"detail": f"Insufficient balance. Available: ${available}"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            payout = Payout.objects.create(
                owner=request.user,
                amount=amount,
                status=PayoutStatus.REQUESTED,
                payment_method=request.data.get("payment_method", "bank_transfer"),
                notes=request.data.get("notes", ""),
            )

        logger.info("payout.requested id=%s owner=%s amount=%s", payout.id, request.user.pk, amount)
        return Response(PayoutSerializer(payout).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        payout = self.get_object()
        if payout.status not in (PayoutStatus.REQUESTED,):
            return Response(
                {"detail": "Only requested payouts can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        payout.status = PayoutStatus.CANCELLED
        payout.save(update_fields=["status", "updated_at"])
        logger.info("payout.cancelled id=%s owner=%s", payout.id, request.user.pk)
        return Response(PayoutSerializer(payout).data)
