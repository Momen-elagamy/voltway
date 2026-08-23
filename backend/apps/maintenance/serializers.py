from rest_framework import serializers

from apps.maintenance.models import MaintenanceEvent, MaintenanceTicket


class MaintenanceTicketSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source="station.name", read_only=True)
    connector_label = serializers.CharField(source="connector.__str__", read_only=True)
    reported_by_email = serializers.CharField(source="reported_by.email", read_only=True, default=None)
    assigned_to_email = serializers.CharField(source="assigned_to.email", read_only=True, default=None)

    class Meta:
        model = MaintenanceTicket
        fields = [
            "id", "station", "station_name", "connector", "connector_label",
            "reported_by", "reported_by_email", "assigned_to", "assigned_to_email",
            "title", "description", "issue_type", "status", "priority",
            "estimated_cost", "resolved_at",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class MaintenanceEventSerializer(serializers.ModelSerializer):
    technician_email = serializers.CharField(source="technician.email", read_only=True, default=None)

    class Meta:
        model = MaintenanceEvent
        fields = [
            "id", "ticket", "technician", "technician_email",
            "action", "notes", "cost", "parts_replaced", "created_at",
        ]
        read_only_fields = ["id", "created_at"]
