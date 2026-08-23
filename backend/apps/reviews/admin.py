from django.contrib import admin

from apps.reviews.models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["id", "station", "driver", "rating", "created_at"]
    list_filter = ["rating"]
    search_fields = ["station__name", "driver__email"]
    raw_id_fields = ["station", "driver", "charging_session"]
