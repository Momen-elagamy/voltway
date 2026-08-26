from rest_framework import permissions, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.maintenance.models import MaintenanceTicket, MaintenanceEvent, TicketStatus
from apps.maintenance.serializers import MaintenanceEventSerializer, MaintenanceTicketSerializer


class OwnerMaintenanceViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = MaintenanceTicketSerializer
    search_fields = ["title", "description"]
    ordering_fields = ["created_at", "priority", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = MaintenanceTicket.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "connector", "reported_by", "assigned_to")

        status_filter = self.request.query_params.get("status")
        station_filter = self.request.query_params.get("station_id")
        priority_filter = self.request.query_params.get("priority")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if priority_filter:
            qs = qs.filter(priority=priority_filter)

        return qs

    def create(self, request, *args, **kwargs):
        from django.http import Http404

        from apps.stations.models import Station

        data = request.data.copy()

        try:
            station = Station.objects.get(
                id=data.get("station"),
                owner=request.user,
            )
        except (Station.DoesNotExist, TypeError, ValueError):
            raise Http404("Station not found or does not belong to you.")

        # Resolve a real charger on this station from the requested type.
        wanted = (data.get("charger_type") or "").lower()
        connectors = list(station.connectors.all())
        connector = None
        for c in connectors:
            if wanted and c.connector_type.lower() == wanted:
                connector = c
                break
        if connector is None and connectors:
            connector = connectors[0]
        if connector is None:
            raise serializers.ValidationError(
                {"detail": "This station has no chargers to attach a ticket to."}
            )
        data["connector"] = connector.pk

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=["get"], url_path="events")
    def list_events(self, request, pk=None):
        ticket = self.get_object()
        events = ticket.events.select_related("technician").all()
        serializer = MaintenanceEventSerializer(events, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="events")
    def create_event(self, request, pk=None):
        ticket = self.get_object()
        serializer = MaintenanceEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(ticket=ticket)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["patch"], url_path="assign")
    def assign_ticket(self, request, pk=None):
        ticket = self.get_object()
        from django.contrib.auth import get_user_model
        User = get_user_model()
        user_id = request.data.get("user_id")
        if not user_id:
            return Response(
                {"detail": "user_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"detail": "User not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        ticket.assigned_to = user
        ticket.status = TicketStatus.ASSIGNED
        ticket.save(update_fields=["assigned_to", "status", "updated_at"])
        return Response(MaintenanceTicketSerializer(ticket).data)

    @action(detail=True, methods=["patch"], url_path="resolve")
    def resolve_ticket(self, request, pk=None):
        from django.utils import timezone
        ticket = self.get_object()
        ticket.status = TicketStatus.RESOLVED
        ticket.resolved_at = timezone.now()
        ticket.save(update_fields=["status", "resolved_at", "updated_at"])
        return Response(MaintenanceTicketSerializer(ticket).data)
