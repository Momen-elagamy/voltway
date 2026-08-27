from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin
from apps.stations.models import Connector, Station, StationStatus
from apps.stations.serializers import ConnectorSerializer, StationListSerializer


class AdminStationListView(generics.ListAPIView):
    serializer_class = StationListSerializer
    permission_classes = [IsAdmin]
    search_fields = ["name", "address", "city", "owner__email"]
    ordering_fields = ["name", "city", "created_at", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Station.objects.select_related("owner").prefetch_related("connectors")
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(address__icontains=search)
                | Q(city__icontains=search)
                | Q(owner__email__icontains=search)
            )
        return qs


class AdminStationActionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            station = Station.objects.get(pk=pk)
        except Station.DoesNotExist:
            return Response(
                {"detail": "Station not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        action = request.data.get("action")
        if action == "approve":
            station.status = StationStatus.ACTIVE
            station.save(update_fields=["status", "updated_at"])
            try:
                from apps.notifications.tasks import send_notification_task
                send_notification_task.delay(
                    station.owner_id,
                    "station_approved",
                    "Station approved",
                    f"Your station '{station.name}' has been approved and is now live.",
                    related_station=station.pk,
                )
            except Exception:
                pass
        elif action == "reject":
            station.status = StationStatus.INACTIVE
            station.save(update_fields=["status", "updated_at"])
        else:
            return Response(
                {"detail": "Invalid action. Use 'approve' or 'reject'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(StationListSerializer(station).data)


class AdminConnectorListView(generics.ListAPIView):
    serializer_class = ConnectorSerializer
    permission_classes = [IsAdmin]
    ordering_fields = ["connector_type", "power_kw", "status", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Connector.objects.select_related("station", "station__owner")
        status_filter = self.request.query_params.get("status")
        station_filter = self.request.query_params.get("station_id")
        type_filter = self.request.query_params.get("connector_type")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if type_filter:
            qs = qs.filter(connector_type=type_filter)

        return qs
