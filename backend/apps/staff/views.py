from rest_framework import permissions, viewsets

from apps.accounts.permissions import IsAdmin
from apps.staff.models import StationStaff
from apps.staff.serializers import StationStaffSerializer


class AdminStaffViewSet(viewsets.ModelViewSet):
    serializer_class = StationStaffSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = StationStaff.objects.select_related("station", "user")
        station_filter = self.request.query_params.get("station_id")
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        return qs
