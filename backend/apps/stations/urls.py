from django.urls import path, include
from rest_framework.routers import DefaultRouter

from apps.stations.admin_views import (
    AdminStationActionView,
    AdminStationListView,
    AdminConnectorListView,
)
from apps.stations.views import StationViewSet

app_name = "stations"

router = DefaultRouter()
router.register("", StationViewSet, basename="station")

urlpatterns = [
    path("admin/", AdminStationListView.as_view(), name="admin-station-list"),
    path("admin/<int:pk>/action/", AdminStationActionView.as_view(), name="admin-station-action"),
    path("admin/connectors/", AdminConnectorListView.as_view(), name="admin-connector-list"),
    path("", include(router.urls)),
]
