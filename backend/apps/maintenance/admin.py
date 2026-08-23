from django.contrib import admin

from apps.maintenance.models import MaintenanceEvent, MaintenanceTicket


@admin.register(MaintenanceTicket)
class MaintenanceTicketAdmin(admin.ModelAdmin):
    list_display = ["id", "title", "station", "connector", "status", "priority", "created_at"]
    list_filter = ["status", "priority"]
    search_fields = ["title", "station__name"]
    raw_id_fields = ["station", "connector", "reported_by", "assigned_to"]


@admin.register(MaintenanceEvent)
class MaintenanceEventAdmin(admin.ModelAdmin):
    list_display = ["id", "ticket", "technician", "action", "cost", "created_at"]
    search_fields = ["action", "ticket__title"]
    raw_id_fields = ["ticket", "technician"]
