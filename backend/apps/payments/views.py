from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.payments.models import Payment
from apps.payments.serializers import PaymentSerializer


class CustomerPaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user
        ).select_related("booking", "charging_session").prefetch_related("transactions")


class AdminPaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Payment.objects.select_related(
            "user", "booking", "charging_session"
        ).prefetch_related("transactions")

        status_filter = self.request.query_params.get("status")
        user_filter = self.request.query_params.get("user_id")
        method_filter = self.request.query_params.get("method")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if user_filter:
            qs = qs.filter(user_id=user_filter)
        if method_filter:
            qs = qs.filter(method=method_filter)

        return qs

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        from apps.payments.services import complete_payment
        payment = complete_payment(self.get_object().id)
        return Response(PaymentSerializer(payment).data)

    @action(detail=True, methods=["post"])
    def refund(self, request, pk=None):
        from apps.payments.services import refund_payment
        reason = request.data.get("reason", "")
        payment = refund_payment(self.get_object().id, reason=reason)
        return Response(PaymentSerializer(payment).data)
