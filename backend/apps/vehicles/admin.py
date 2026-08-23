from django.contrib import admin

from apps.vehicles.models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ["make", "model_name", "year", "license_plate", "connector_type", "owner", "created_at"]
    list_filter = ["connector_type", "year"]
    search_fields = ["make", "model_name", "license_plate", "owner__email"]
    ordering = ["-created_at"]
