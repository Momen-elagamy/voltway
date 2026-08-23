from django.contrib import admin

from apps.staff.models import StationStaff


@admin.register(StationStaff)
class StationStaffAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "station", "role", "is_active", "joined_at"]
    list_filter = ["is_active", "role"]
    search_fields = ["user__email", "station__name"]
    raw_id_fields = ["user", "station"]
