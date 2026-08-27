from decimal import Decimal, InvalidOperation

import logging

from django.contrib.auth import get_user_model
from django.db.models import Count
from django.utils import timezone
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.disputes.models import Dispute, DisputeMessage, DisputeStatus
from apps.disputes.serializers import (
    DisputeCreateSerializer,
    DisputeMessageSerializer,
    DisputeSerializer,
)

logger = logging.getLogger("voltway.disputes")

User = get_user_model()


class CustomerDisputeViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Customers can open and track disputes, but never modify their status,
    resolution or refund amount — that is admin-only."""

    serializer_class = DisputeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Dispute.objects.filter(user=self.request.user)
            .select_related("assigned_to")
            .annotate(message_count_annotated=Count("messages"))
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        dispute = serializer.save(user=self.request.user)
        try:
            from apps.accounts.models import User
            from apps.notifications.tasks import send_notification_task
            admin_ids = list(
                User.objects.filter(role="admin").values_list("id", flat=True)
            )
            for admin_id in admin_ids:
                send_notification_task.delay(
                    admin_id,
                    "dispute_opened",
                    "New dispute opened",
                    f"{self.request.user.email} opened a dispute: {dispute.subject}.",
                )
        except Exception:
            pass

    def create(self, request, *args, **kwargs):
        serializer = DisputeCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(DisputeSerializer(serializer.instance).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        """Conversation thread on the customer's own dispute."""
        dispute = self.get_object()
        if request.method == "GET":
            msgs = dispute.messages.select_related("sender").all()
            return Response(DisputeMessageSerializer(msgs, many=True).data)
        body = (request.data.get("body") or "").strip()
        if not body:
            return Response(
                {"detail": "Message body cannot be empty."}, status=400
            )
        msg = DisputeMessage.objects.create(
            dispute=dispute,
            sender=request.user,
            is_staff=False,
            body=body,
        )
        _log_dispute_action(request.user, "support.message_sent", dispute)
        return Response(DisputeMessageSerializer(msg).data, status=201)


class AdminDisputeViewSet(viewsets.ModelViewSet):
    serializer_class = DisputeSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = (
            Dispute.objects.select_related("user", "assigned_to")
            .annotate(message_count_annotated=Count("messages"))
            .order_by("-created_at")
        )
        status_filter = self.request.query_params.get("status")
        type_filter = self.request.query_params.get("dispute_type")
        if status_filter:
            qs = qs.filter(status=status_filter)
        if type_filter:
            qs = qs.filter(dispute_type=type_filter)
        return qs

    @action(detail=True, methods=["patch"], url_path="assign")
    def assign(self, request, pk=None):
        dispute = self.get_object()
        user_id = request.data.get("user_id")
        if not user_id:
            return Response({"detail": "user_id is required."}, status=400)
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)
        dispute.assigned_to = user
        dispute.status = DisputeStatus.UNDER_REVIEW
        dispute.save(update_fields=["assigned_to", "status", "updated_at"])
        _log_dispute_action(request.user, "dispute.assigned", dispute)
        return Response(DisputeSerializer(dispute).data)

    @action(detail=True, methods=["patch"], url_path="resolve")
    def resolve(self, request, pk=None):
        dispute = self.get_object()
        resolution = request.data.get("resolution", "")
        refund_amount = request.data.get("refund_amount", 0)

        try:
            refund_amount = Decimal(str(refund_amount))
        except (InvalidOperation, TypeError, ValueError):
            return Response(
                {"detail": "refund_amount must be a valid number."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if refund_amount < 0:
            return Response(
                {"detail": "refund_amount cannot be negative."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dispute.resolution = resolution
        dispute.refund_amount = refund_amount
        dispute.status = DisputeStatus.RESOLVED
        dispute.save(update_fields=["resolution", "refund_amount", "status", "updated_at"])
        _log_dispute_action(request.user, "dispute.resolved", dispute)

        try:
            from apps.notifications.tasks import send_notification_task
            send_notification_task.delay(
                dispute.user_id,
                "dispute_resolved",
                "Dispute resolved",
                f"Your dispute '{dispute.subject}' has been resolved. {resolution}".strip(),
            )
        except Exception:
            pass

        if refund_amount > 0 and dispute.payment_id:
            from apps.payments.services import refund_payment
            try:
                refund_payment(
                    dispute.payment.id,
                    reason=f"Dispute #{dispute.id} resolved",
                    amount=refund_amount,
                )
                logger.info(
                    "dispute.refunded dispute=%s payment=%s amount=%s",
                    dispute.id, dispute.payment_id, refund_amount,
                )
            except ValueError as e:
                logger.warning("dispute.refund_skipped dispute=%s: %s", dispute.id, e)

        return Response(DisputeSerializer(dispute).data)

    @action(detail=True, methods=["patch"], url_path="reject")
    def reject(self, request, pk=None):
        dispute = self.get_object()
        dispute.resolution = request.data.get("reason", "")
        dispute.status = DisputeStatus.REJECTED
        dispute.save(update_fields=["resolution", "status", "updated_at"])
        _log_dispute_action(request.user, "dispute.rejected", dispute)
        return Response(DisputeSerializer(dispute).data)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        """Conversation thread; admin replies are flagged is_staff."""
        dispute = self.get_object()
        if request.method == "GET":
            msgs = dispute.messages.select_related("sender").all()
            return Response(DisputeMessageSerializer(msgs, many=True).data)
        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail": "Message body cannot be empty."}, status=400)
        msg = DisputeMessage.objects.create(
            dispute=dispute,
            sender=request.user,
            is_staff=True,
            body=body,
        )
        from apps.notifications.services import send_notification

        send_notification(
            dispute.user,
            "general",
            "Support replied to your ticket",
            f"Your ticket '{dispute.subject}' received a reply.",
        )
        _log_dispute_action(request.user, "support.admin_reply", dispute)
        return Response(DisputeMessageSerializer(msg).data, status=201)


def _log_dispute_action(actor, action, dispute):
    from apps.accounts.models import AuditLog

    AuditLog.objects.create(
        actor=actor,
        action=action,
        target_type="dispute",
        target_id=str(dispute.pk),
    )
