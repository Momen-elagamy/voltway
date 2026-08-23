from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.stations.models import Station, Connector
from apps.stations.serializers import ConnectorSerializer, StationDetailSerializer


class OwnerStationViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = StationDetailSerializer
    search_fields = ["name", "address", "city"]
    ordering_fields = ["name", "city", "created_at", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return Station.objects.filter(owner=self.request.user).select_related("owner").prefetch_related("connectors")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["get"], url_path="chargers")
    def list_chargers(self, request, pk=None):
        station = self.get_object()
        connectors = station.connectors.all()
        serializer = ConnectorSerializer(connectors, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="chargers")
    def create_charger(self, request, pk=None):
        station = self.get_object()
        serializer = ConnectorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(station=station)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class OwnerChargerViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = ConnectorSerializer

    def get_queryset(self):
        return Connector.objects.filter(
            station__owner=self.request.user
        ).select_related("station")

    def perform_create(self, serializer):
        station_id = self.request.data.get("station")
        if station_id:
            station = Station.objects.get(id=station_id, owner=self.request.user)
            serializer.save(station=station)
