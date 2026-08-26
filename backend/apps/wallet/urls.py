from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.wallet.views import WalletViewSet

app_name = "wallet"

router = DefaultRouter()
router.register("my", WalletViewSet, basename="wallet")

urlpatterns = [
    path("", include(router.urls)),
]
