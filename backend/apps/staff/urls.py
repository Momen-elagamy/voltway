from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.staff.views import AdminStaffViewSet

app_name = "staff"

router = DefaultRouter()
router.register("admin", AdminStaffViewSet, basename="admin-staff")

urlpatterns = [
    path("", include(router.urls)),
]
