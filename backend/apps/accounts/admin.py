from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.accounts.admin_audit import AuditLog
from apps.accounts.models import OwnerApplication, User, UserProfile


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    model = User
    list_display = ["email", "first_name", "last_name", "role", "is_active", "date_joined"]
    list_filter = ["role", "is_active", "is_staff"]
    search_fields = ["email", "first_name", "last_name"]
    ordering = ["-date_joined"]

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal info", {"fields": ("first_name", "last_name", "phone_number")}),
        ("Permissions", {"fields": ("role", "is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2", "first_name", "last_name", "role"),
            },
        ),
    )
    readonly_fields = ["date_joined", "updated_at"]


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "preferred_language", "timezone", "created_at"]
    search_fields = ["user__email"]


@admin.register(OwnerApplication)
class OwnerApplicationAdmin(admin.ModelAdmin):
    list_display = [
        "user",
        "business_name",
        "business_type",
        "status",
        "reviewed_at",
        "created_at",
    ]
    list_filter = ["status", "business_type"]
    search_fields = ["user__email", "business_name"]
    readonly_fields = ["user", "reviewed_at", "created_at", "updated_at"]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ["actor", "action", "target_type", "target_id", "ip_address", "created_at"]
    list_filter = ["action", "target_type"]
    search_fields = ["actor__email", "action", "target_type"]
    readonly_fields = ["actor", "action", "target_type", "target_id", "details", "ip_address", "created_at"]
