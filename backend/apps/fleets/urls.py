from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.fleets.views import FleetMemberViewSet, FleetVehicleViewSet, FleetViewSet

app_name = "fleets"

router = DefaultRouter()
router.register("fleets", FleetViewSet, basename="fleet")
router.register("vehicles", FleetVehicleViewSet, basename="fleet-vehicle")
router.register("members", FleetMemberViewSet, basename="fleet-member")

urlpatterns = [
    path("", include(router.urls)),
]
