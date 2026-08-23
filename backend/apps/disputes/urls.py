from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.disputes.views import AdminDisputeViewSet, CustomerDisputeViewSet

app_name = "disputes"

router = DefaultRouter()
router.register("my", CustomerDisputeViewSet, basename="customer-dispute")
router.register("admin", AdminDisputeViewSet, basename="admin-dispute")

urlpatterns = [
    path("", include(router.urls)),
]
