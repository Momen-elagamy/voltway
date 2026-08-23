from django.contrib import admin

from apps.charging.models import ChargingSession


@admin.register(ChargingSession)
class ChargingSessionAdmin(admin.ModelAdmin):
    list_display = ["id", "driver", "station", "connector", "status", "start_time", "total_cost"]
    list_filter = ["status", "station"]
    search_fields = ["driver__email", "station__name"]
    raw_id_fields = ["driver", "station", "connector", "vehicle", "booking"]
