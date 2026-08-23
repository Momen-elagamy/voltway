from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.payouts.views import AdminPayoutViewSet

app_name = "payouts"

router = DefaultRouter()
router.register("admin", AdminPayoutViewSet, basename="admin-payout")

urlpatterns = [
    path("", include(router.urls)),
]
