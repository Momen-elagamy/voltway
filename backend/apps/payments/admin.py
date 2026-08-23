from django.contrib import admin

from apps.payments.models import Payment, TransactionRecord


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "amount", "platform_fee", "status", "method", "created_at"]
    list_filter = ["status", "method"]
    search_fields = ["user__email", "transaction_id"]
    raw_id_fields = ["user", "booking", "charging_session"]


@admin.register(TransactionRecord)
class TransactionRecordAdmin(admin.ModelAdmin):
    list_display = ["id", "payment", "type", "amount", "created_at"]
    list_filter = ["type"]
    raw_id_fields = ["payment"]
