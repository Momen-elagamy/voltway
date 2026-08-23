from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.payments.views import AdminPaymentViewSet, CustomerPaymentViewSet

app_name = "payments"

router = DefaultRouter()
router.register("my", CustomerPaymentViewSet, basename="customer-payment")
router.register("admin", AdminPaymentViewSet, basename="admin-payment")

urlpatterns = [
    path("", include(router.urls)),
]
