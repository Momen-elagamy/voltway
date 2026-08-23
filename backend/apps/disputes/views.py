from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.disputes.models import Dispute, DisputeStatus
from apps.disputes.serializers import DisputeCreateSerializer, DisputeSerializer

User = get_user_model()


class CustomerDisputeViewSet(viewsets.ModelViewSet):
    serializer_class = DisputeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Dispute.objects.filter(
            user=self.request.user
        ).select_related("assigned_to")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = DisputeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(DisputeSerializer(serializer.instance).data, status=status.HTTP_201_CREATED)


class AdminDisputeViewSet(viewsets.ModelViewSet):
    serializer_class = DisputeSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Dispute.objects.select_related("user", "assigned_to")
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
        return Response(DisputeSerializer(dispute).data)

    @action(detail=True, methods=["patch"], url_path="resolve")
    def resolve(self, request, pk=None):
        dispute = self.get_object()
        resolution = request.data.get("resolution", "")
        refund_amount = request.data.get("refund_amount", 0)
        dispute.resolution = resolution
        dispute.refund_amount = refund_amount
        dispute.status = DisputeStatus.RESOLVED
        dispute.save(update_fields=["resolution", "refund_amount", "status", "updated_at"])
        return Response(DisputeSerializer(dispute).data)

    @action(detail=True, methods=["patch"], url_path="reject")
    def reject(self, request, pk=None):
        dispute = self.get_object()
        dispute.resolution = request.data.get("reason", "")
        dispute.status = DisputeStatus.REJECTED
        dispute.save(update_fields=["resolution", "status", "updated_at"])
        return Response(DisputeSerializer(dispute).data)
