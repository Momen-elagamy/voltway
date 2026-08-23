from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.staff.models import StationStaff
from apps.staff.serializers import StationStaffSerializer


class OwnerStaffViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = StationStaffSerializer
    search_fields = ["user__email", "role"]
    ordering_fields = ["joined_at", "role"]
    ordering = ["-joined_at"]

    def get_queryset(self):
        return StationStaff.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "user")

    def perform_create(self, serializer):
        station_id = self.request.data.get("station")
        from apps.stations.models import Station
        station = Station.objects.get(id=station_id, owner=self.request.user)
        serializer.save(station=station)
