from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.notifications.views import (
    AdminNotificationTemplateViewSet,
    AdminNotificationViewSet,
    NotificationViewSet,
)

app_name = "notifications"

router = DefaultRouter()
# Specific prefixes first: otherwise "admin/<pk>/" swallows "admin/templates/".
router.register(
    "admin/templates",
    AdminNotificationTemplateViewSet,
    basename="admin-notification-template",
)
router.register("admin", AdminNotificationViewSet, basename="admin-notification")
router.register("my", NotificationViewSet, basename="notification")

urlpatterns = [
    path("", include(router.urls)),
]
