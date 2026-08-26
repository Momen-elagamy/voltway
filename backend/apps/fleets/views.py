from django.db import models
from rest_framework import permissions, viewsets

from apps.fleets.models import Fleet, FleetMember, FleetVehicle
from apps.fleets.serializers import FleetMemberSerializer, FleetSerializer, FleetVehicleSerializer


def _user_manages_fleet(user, fleet):
    """Owner or manager-level members may mutate a fleet."""
    if fleet.owner_id == user.pk:
        return True
    return FleetMember.objects.filter(
        fleet=fleet,
        user=user,
        role=FleetMember.MemberRole.MANAGER,
    ).exists()


class FleetViewSet(viewsets.ModelViewSet):
    serializer_class = FleetSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Fleet.objects.filter(
                models.Q(owner=self.request.user) |
                models.Q(members__user=self.request.user)
            )
            .distinct()
            .order_by("-created_at")
            .annotate(
                vehicle_count=models.Count("fleet_vehicles", distinct=True),
                member_count=models.Count("members", distinct=True),
            )
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_update(self, serializer):
        if not _user_manages_fleet(self.request.user, serializer.instance):
            self.permission_denied(
                self.request, message="Only the fleet owner or managers can modify this fleet."
            )
        serializer.save()

    def perform_destroy(self, instance):
        if instance.owner_id != self.request.user.pk:
            self.permission_denied(
                self.request, message="Only the fleet owner can delete this fleet."
            )
        instance.delete()


class FleetVehicleViewSet(viewsets.ModelViewSet):
    serializer_class = FleetVehicleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            FleetVehicle.objects.filter(fleet__owner=self.request.user)
            .select_related("vehicle")
        )


class FleetMemberViewSet(viewsets.ModelViewSet):
    serializer_class = FleetMemberSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            FleetMember.objects.filter(fleet__owner=self.request.user)
            .select_related("user")
        )
