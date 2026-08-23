from django.db import models
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.fleets.models import Fleet, FleetMember, FleetVehicle
from apps.fleets.serializers import FleetMemberSerializer, FleetSerializer, FleetVehicleSerializer


class FleetViewSet(viewsets.ModelViewSet):
    serializer_class = FleetSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Fleet.objects.filter(
            models.Q(owner=self.request.user) |
            models.Q(members__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class FleetVehicleViewSet(viewsets.ModelViewSet):
    serializer_class = FleetVehicleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return FleetVehicle.objects.filter(
            fleet__owner=self.request.user
        ).select_related("vehicle")


class FleetMemberViewSet(viewsets.ModelViewSet):
    serializer_class = FleetMemberSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return FleetMember.objects.filter(
            fleet__owner=self.request.user
        ).select_related("user")
