from django.contrib import admin

from apps.fleets.models import Fleet, FleetMember, FleetVehicle


@admin.register(Fleet)
class FleetAdmin(admin.ModelAdmin):
    list_display = ["name", "owner", "created_at"]
    search_fields = ["name", "owner__email"]
    list_filter = ["created_at"]


@admin.register(FleetVehicle)
class FleetVehicleAdmin(admin.ModelAdmin):
    list_display = ["fleet", "vehicle", "added_at"]
    raw_id_fields = ["fleet", "vehicle"]


@admin.register(FleetMember)
class FleetMemberAdmin(admin.ModelAdmin):
    list_display = ["fleet", "user", "role", "joined_at"]
    list_filter = ["role"]
    raw_id_fields = ["fleet", "user"]
