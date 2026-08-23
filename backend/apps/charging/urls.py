from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.charging.views import AdminSessionViewSet, CustomerSessionViewSet, SessionManagementViewSet

app_name = "charging"

router = DefaultRouter()
router.register("my", CustomerSessionViewSet, basename="customer-session")
router.register("admin", AdminSessionViewSet, basename="admin-session")
router.register("manage", SessionManagementViewSet, basename="session-manage")

urlpatterns = [
    path("", include(router.urls)),
]
