from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.fleets.views import FleetMemberViewSet, FleetVehicleViewSet, FleetViewSet

app_name = "fleets"

router = DefaultRouter()
# Specific prefixes must be registered before the catch-all "" prefix,
# otherwise the fleet-detail pattern swallows nested routes.
router.register("vehicles", FleetVehicleViewSet, basename="fleet-vehicle")
router.register("members", FleetMemberViewSet, basename="fleet-member")
router.register("", FleetViewSet, basename="fleet")

urlpatterns = [
    path("", include(router.urls)),
]
