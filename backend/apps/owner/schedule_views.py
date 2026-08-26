from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.pricing.models import OperatingHours
from apps.pricing.serializers import OperatingHoursSerializer


class OwnerScheduleViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = OperatingHoursSerializer

    def get_queryset(self):
        return OperatingHours.objects.filter(
            station__owner=self.request.user
        ).select_related("station")

    def perform_create(self, serializer):
        from django.http import Http404

        from apps.stations.models import Station
        try:
            station = Station.objects.get(id=self.request.data.get("station"), owner=self.request.user)
        except (Station.DoesNotExist, TypeError, ValueError):
            raise Http404("Station not found or does not belong to you.")
        serializer.save(station=station)

    @action(detail=False, methods=["post"], url_path="bulk")
    def bulk_update(self, request):
        schedule_data = request.data.get("schedule", [])
        station_id = request.data.get("station_id")

        if not station_id:
            return Response(
                {"detail": "station_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from django.http import Http404

        from apps.stations.models import Station
        try:
            station = Station.objects.get(id=station_id, owner=request.user)
        except (Station.DoesNotExist, TypeError, ValueError):
            raise Http404("Station not found or does not belong to you.")

        created = []
        for entry in schedule_data:
            obj, _ = OperatingHours.objects.update_or_create(
                station=station,
                day_of_week=entry["day_of_week"],
                defaults={
                    "open_time": entry.get("open_time", "08:00"),
                    "close_time": entry.get("close_time", "22:00"),
                    "is_closed": entry.get("is_closed", False),
                    "peak_start": entry.get("peak_start"),
                    "peak_end": entry.get("peak_end"),
                },
            )
            created.append(OperatingHoursSerializer(obj).data)

        return Response(created, status=status.HTTP_200_OK)
