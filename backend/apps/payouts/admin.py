from django.contrib import admin

from apps.payouts.models import Payout


@admin.register(Payout)
class PayoutAdmin(admin.ModelAdmin):
    list_display = ["id", "owner", "amount", "status", "created_at"]
    list_filter = ["status"]
    search_fields = ["owner__email"]
    raw_id_fields = ["owner"]
