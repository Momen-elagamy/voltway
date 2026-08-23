from rest_framework import permissions
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.charging.models import ChargingSession
from apps.charging.serializers import ChargingSessionSerializer


class OwnerSessionViewSet(ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = ChargingSessionSerializer
    search_fields = ["driver__email"]
    ordering_fields = ["start_time", "status", "total_cost", "energy_delivered_kwh"]
    ordering = ["-start_time"]

    def get_queryset(self):
        qs = ChargingSession.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "connector", "driver", "vehicle")

        status_filter = self.request.query_params.get("status")
        station_filter = self.request.query_params.get("station_id")
        connector_filter = self.request.query_params.get("connector_id")
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if connector_filter:
            qs = qs.filter(connector_id=connector_filter)
        if date_from:
            qs = qs.filter(start_time__date__gte=date_from)
        if date_to:
            qs = qs.filter(end_time__date__lte=date_to)

        return qs
