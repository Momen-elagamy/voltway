from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.maintenance.models import MaintenanceEvent, MaintenanceTicket
from apps.maintenance.serializers import MaintenanceEventSerializer, MaintenanceTicketSerializer


class AdminMaintenanceViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceTicketSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = MaintenanceTicket.objects.select_related(
            "station", "connector", "reported_by", "assigned_to"
        )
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

    def perform_create(self, serializer):
        ticket = serializer.save()
        station = MaintenanceTicket.objects.select_related("station__owner").get(pk=ticket.pk).station
        try:
            from apps.notifications.tasks import send_notification_task
            send_notification_task.delay(
                station.owner_id,
                "maintenance_created",
                "New maintenance ticket",
                f"A maintenance issue was reported for {station.name}: {ticket.title}.",
                related_station=station.pk,
            )
        except Exception:
            pass

    @action(detail=True, methods=["get"], url_path="events")
    def list_events(self, request, pk=None):
        ticket = self.get_object()
        events = ticket.events.select_related("technician").all()
        return Response(MaintenanceEventSerializer(events, many=True).data)

    @action(detail=True, methods=["post"], url_path="events")
    def create_event(self, request, pk=None):
        ticket = self.get_object()
        serializer = MaintenanceEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(ticket=ticket)
        return Response(serializer.data, status=201)

    @action(detail=True, methods=["patch"], url_path="assign")
    def assign_ticket(self, request, pk=None):
        ticket = self.get_object()
        from django.contrib.auth import get_user_model
        User = get_user_model()
        user_id = request.data.get("user_id")
        if not user_id:
            return Response({"detail": "user_id is required."}, status=400)
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)
        ticket.assigned_to = user
        ticket.status = "assigned"
        ticket.save(update_fields=["assigned_to", "status", "updated_at"])
        _notify_maintenance_updated(ticket, "Ticket assigned")
        return Response(MaintenanceTicketSerializer(ticket).data)

    @action(detail=True, methods=["patch"], url_path="resolve")
    def resolve_ticket(self, request, pk=None):
        ticket = self.get_object()
        ticket.status = "resolved"
        ticket.resolved_at = timezone.now()
        ticket.save(update_fields=["status", "resolved_at", "updated_at"])
        _notify_maintenance_updated(ticket, "Ticket resolved")
        return Response(MaintenanceTicketSerializer(ticket).data)


def _notify_maintenance_updated(ticket, summary):
    station = ticket.station if hasattr(ticket, "station") else MaintenanceTicket.objects.select_related("station__owner").get(pk=ticket.pk).station
    try:
        from apps.notifications.tasks import send_notification_task
        send_notification_task.delay(
            station.owner_id,
            "maintenance_updated",
            summary,
            f"Maintenance ticket '{ticket.title}' on {station.name} has been updated to '{ticket.status}'.",
            related_station=station.pk,
        )
    except Exception:
        pass


from django.utils import timezone
