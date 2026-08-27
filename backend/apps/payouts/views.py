from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.payouts.models import Payout, PayoutStatus
from apps.payouts.serializers import PayoutSerializer


class AdminPayoutViewSet(viewsets.ModelViewSet):
    serializer_class = PayoutSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Payout.objects.select_related("owner")
        status_filter = self.request.query_params.get("status")
        owner_filter = self.request.query_params.get("owner_id")
        if status_filter:
            qs = qs.filter(status=status_filter)
        if owner_filter:
            qs = qs.filter(owner_id=owner_filter)
        return qs

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        payout = self.get_object()
        if payout.status != PayoutStatus.REQUESTED:
            return Response(
                {"detail": "Only requested payouts can be approved."},
                status=400,
            )
        from django.utils import timezone
        payout.status = PayoutStatus.COMPLETED
        payout.processed_at = timezone.now()
        payout.save(update_fields=["status", "processed_at", "updated_at"])
        try:
            from apps.notifications.tasks import send_notification_task
            send_notification_task.delay(
                payout.owner_id,
                "payout_completed",
                "Payout completed",
                f"Your payout of ${payout.amount} has been processed.",
            )
        except Exception:
            pass
        return Response(PayoutSerializer(payout).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        payout = self.get_object()
        if payout.status not in (PayoutStatus.REQUESTED, PayoutStatus.PROCESSING):
            return Response(
                {"detail": "Only requested or processing payouts can be rejected."},
                status=400,
            )
        payout.status = PayoutStatus.FAILED
        payout.notes = request.data.get("reason", payout.notes)
        payout.save(update_fields=["status", "notes", "updated_at"])
        return Response(PayoutSerializer(payout).data)
