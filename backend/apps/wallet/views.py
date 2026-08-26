from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.wallet.models import WalletTransaction
from apps.wallet.serializers import WalletSerializer, WalletTransactionSerializer
from apps.wallet.services import get_or_create_wallet, top_up


class WalletViewSet(viewsets.ReadOnlyModelViewSet):
    """Wallet overview + transaction ledger + top-up for the logged-in user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = WalletTransactionSerializer

    pagination_class = None  # ledger is small per user; keep the payload simple

    def get_throttles(self):
        if self.action == "topup":
            self.throttle_scope = "payout_request"  # reuse 10/hour budget
            return [ScopedRateThrottle()]
        return []

    def get_queryset(self):
        wallet = get_or_create_wallet(self.request.user)
        return (
            WalletTransaction.objects.filter(wallet=wallet)
            .select_related("wallet")
            .order_by("-created_at")
        )

    def list(self, request, *args, **kwargs):
        wallet = get_or_create_wallet(request.user)
        transactions = self.get_queryset()
        return Response(
            {
                "wallet": WalletSerializer(wallet).data,
                "transactions": WalletTransactionSerializer(transactions, many=True).data,
            }
        )

    def retrieve(self, request, *args, **kwargs):
        return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=False, methods=["post"], url_path="topup")
    def topup(self, request):
        amount = request.data.get("amount")
        payment_method = request.data.get("payment_method", "credit_card")
        try:
            tx = top_up(
                request.user,
                amount,
                payment_method=payment_method,
                description="Wallet top-up",
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        wallet = get_or_create_wallet(request.user)
        return Response(
            {
                "detail": "Top-up successful.",
                "transaction": WalletTransactionSerializer(tx).data,
                "wallet": WalletSerializer(wallet).data,
            },
            status=status.HTTP_201_CREATED,
        )
