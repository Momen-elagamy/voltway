from django.contrib import admin

from apps.disputes.models import Dispute


@admin.register(Dispute)
class DisputeAdmin(admin.ModelAdmin):
    list_display = ["subject", "user", "dispute_type", "status", "created_at"]
    list_filter = ["status", "dispute_type"]
    search_fields = ["subject", "description", "user__email"]
    raw_id_fields = ["user", "assigned_to", "booking", "charging_session", "payment"]
