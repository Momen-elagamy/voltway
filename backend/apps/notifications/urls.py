from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.notifications.views import AdminNotificationViewSet, NotificationViewSet

app_name = "notifications"

router = DefaultRouter()
router.register("my", NotificationViewSet, basename="notification")
router.register("admin", AdminNotificationViewSet, basename="admin-notification")

urlpatterns = [
    path("", include(router.urls)),
]
