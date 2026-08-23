from django.contrib import admin

from apps.stations.models import Connector, Station


class ConnectorInline(admin.TabularInline):
    model = Connector
    extra = 1


@admin.register(Station)
class StationAdmin(admin.ModelAdmin):
    list_display = ["name", "city", "status", "owner", "created_at"]
    list_filter = ["status", "city"]
    search_fields = ["name", "address", "owner__email"]
    ordering = ["-created_at"]
    inlines = [ConnectorInline]


@admin.register(Connector)
class ConnectorAdmin(admin.ModelAdmin):
    list_display = ["station", "connector_type", "power_kw", "price_per_kwh", "status"]
    list_filter = ["connector_type", "status"]
    search_fields = ["station__name"]
