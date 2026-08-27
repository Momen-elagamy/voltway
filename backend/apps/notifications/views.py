from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)
from apps.notifications.serializers import (
    NotificationCreateSerializer,
    NotificationPreferenceSerializer,
    NotificationSerializer,
    NotificationTemplateSerializer,
)
from apps.notifications.services import send_notification


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user
        )

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notification).data)

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({"marked_read": count})

    @action(detail=False, methods=["get"])
    def unread_count(self, request):
        count = self.get_queryset().filter(is_read=False).count()
        return Response({"unread_count": count})

    @action(detail=False, methods=["get", "patch"], url_path="preferences")
    def preferences(self, request):
        pref, _ = NotificationPreference.objects.get_or_create(user=request.user)
        if request.method == "PATCH":
            serializer = NotificationPreferenceSerializer(
                pref, data=request.data, partial=True
            )
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        return Response(NotificationPreferenceSerializer(pref).data)


class AdminNotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationCreateSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Notification.objects.select_related("recipient")
        notification_type = self.request.query_params.get("type")
        is_read = self.request.query_params.get("is_read")
        search = self.request.query_params.get("search")
        if notification_type:
            qs = qs.filter(notification_type=notification_type)
        if is_read is not None and is_read != "":
            qs = qs.filter(is_read=is_read.lower() in ("true", "1", "yes"))
        if search:
            from django.db.models import Q
            qs = qs.filter(Q(title__icontains=search) | Q(message__icontains=search))
        return qs.order_by("-created_at")

    def perform_create(self, serializer):
        instance = send_notification(
            recipient=serializer.validated_data["recipient"],
            notification_type=serializer.validated_data.get(
                "notification_type", "general"
            ),
            title=serializer.validated_data.get("title", ""),
            message=serializer.validated_data.get("message", ""),
            related_booking=serializer.validated_data.get("related_booking"),
            related_station=serializer.validated_data.get("related_station"),
            related_session=serializer.validated_data.get("related_session"),
        )
        if instance is None:
            self.permission_denied(
                self.request,
                message="Recipient has muted this notification type.",
                code="notification_muted",
            )
        serializer.instance = instance


class AdminNotificationTemplateViewSet(viewsets.ModelViewSet):
    queryset = NotificationTemplate.objects.all()
    serializer_class = NotificationTemplateSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    filter_backends = []
    ordering = ["key"]

    def perform_create(self, serializer):
        serializer.save(updated_by=self.request.user)

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)