from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.maintenance.views import AdminMaintenanceViewSet

app_name = "maintenance"

router = DefaultRouter()
router.register("admin", AdminMaintenanceViewSet, basename="admin-maintenance")

urlpatterns = [
    path("", include(router.urls)),
]
