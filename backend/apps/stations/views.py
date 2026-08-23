from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.stations.filters import StationFilter
from apps.stations.models import Station, StationStatus
from apps.stations.permissions import StationPermission
from apps.stations.serializers import StationDetailSerializer, StationListSerializer


class StationViewSet(viewsets.ModelViewSet):
    permission_classes = [StationPermission]
    filterset_class = StationFilter
    search_fields = ["name", "description", "address"]
    ordering_fields = ["name", "city", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Station.objects.select_related("owner").prefetch_related("connectors")
        if self.request.user.is_authenticated and self.request.user.role in ("station_owner", "admin"):
            return qs
        return qs.exclude(status=StationStatus.PENDING_REVIEW)

    def get_serializer_class(self):
        if self.action == "list":
            return StationListSerializer
        return StationDetailSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
