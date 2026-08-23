from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.vehicles.models import Vehicle
from apps.vehicles.permissions import VehiclePermission
from apps.vehicles.serializers import VehicleSerializer


class VehicleViewSet(viewsets.ModelViewSet):
    serializer_class = VehicleSerializer
    permission_classes = [IsAuthenticated, VehiclePermission]

    def get_queryset(self):
        return Vehicle.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
