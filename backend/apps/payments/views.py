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
        ).select_related(
            "booking", "charging_session",
            "charging_session__station", "charging_session__connector",
        ).prefetch_related("transactions")

    @action(detail=True, methods=["get"], url_path="invoice")
    def invoice(self, request, pk=None):
        """Authoritative, server-computed invoice for one payment."""
        payment = self.get_object()
        session = payment.charging_session
        station = getattr(session, "station", None)
        lines = []
        if session is not None:
            energy = session.energy_delivered_kwh
            energy_cost = session.total_cost - (session.session_fee or 0) - (session.idle_fee or 0)
            unit_price = (
                session.connector.price_per_kwh if session.connector_id else None
            )
            lines.append(
                {
                    "description": f"Energy ({energy} kWh"
                    + (f" @ ${unit_price}/kWh)" if unit_price else ")"),
                    "amount": str(energy_cost),
                }
            )
            if session.session_fee:
                lines.append({"description": "Session fee", "amount": str(session.session_fee)})
            if session.idle_fee:
                lines.append({"description": "Idle fee", "amount": str(session.idle_fee)})
        elif payment.booking is not None:
            lines.append(
                {
                    "description": f"Booking #{payment.booking_id} at {payment.booking.station.name}",
                    "amount": str(payment.amount),
                }
            )
        else:
            lines.append({"description": "Payment", "amount": str(payment.amount)})

        return Response(
            {
                "invoice_number": f"VW-{payment.created_at:%Y%m%d}-{payment.pk:06d}",
                "issued_at": payment.updated_at,
                "status": payment.status,
                "method": payment.method,
                "customer": {
                    "email": payment.user.email,
                    "name": payment.user.get_full_name(),
                },
                "station": {
                    "name": station.name,
                    "address": station.address,
                    "city": station.city,
                }
                if station
                else None,
                "session": {
                    "id": session.pk,
                    "start_time": session.start_time,
                    "end_time": session.end_time,
                    "energy_kwh": session.energy_delivered_kwh,
                }
                if session
                else None,
                "lines": lines,
                "total": str(payment.amount),
                "platform_fee": str(payment.platform_fee),
                "transactions": [
                    {"type": t.type, "amount": str(t.amount), "created_at": t.created_at}
                    for t in payment.transactions.all()
                ],
            }
        )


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
