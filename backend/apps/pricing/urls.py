from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.pricing.views import OperatingHoursViewSet, PricingRuleViewSet, calculate_price

app_name = "pricing"

router = DefaultRouter()
router.register("rules", PricingRuleViewSet, basename="pricing-rule")
router.register("hours", OperatingHoursViewSet, basename="operating-hours")

urlpatterns = [
    path("calculate/", calculate_price, name="calculate-price"),
    path("", include(router.urls)),
]
