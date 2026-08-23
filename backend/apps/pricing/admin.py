from django.contrib import admin

from apps.pricing.models import OperatingHours, PricingRule


@admin.register(PricingRule)
class PricingRuleAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "station", "pricing_type", "price_per_kwh", "is_active"]
    list_filter = ["pricing_type", "is_active"]
    search_fields = ["name", "station__name"]
    raw_id_fields = ["station"]


@admin.register(OperatingHours)
class OperatingHoursAdmin(admin.ModelAdmin):
    list_display = ["id", "station", "day_of_week", "open_time", "close_time", "is_closed"]
    list_filter = ["day_of_week", "is_closed"]
    search_fields = ["station__name"]
    raw_id_fields = ["station"]
