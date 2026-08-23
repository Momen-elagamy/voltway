from django.conf import settings
from django.db import models


class StaffPermission(models.TextChoices):
    VIEW_STATION = "view_station", "View Station"
    MANAGE_CHARGERS = "manage_chargers", "Manage Chargers"
    MANAGE_BOOKINGS = "manage_bookings", "Manage Bookings"
    VIEW_REVENUE = "view_revenue", "View Revenue"
    MANAGE_PRICING = "manage_pricing", "Manage Pricing"
    MANAGE_MAINTENANCE = "manage_maintenance", "Manage Maintenance"
    MANAGE_STAFF = "manage_staff", "Manage Staff"
    VIEW_REPORTS = "view_reports", "View Reports"


class StationStaff(models.Model):
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="staff_members",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_memberships",
    )
    role = models.CharField(max_length=100, help_text="e.g. Manager, Operator, Technician")
    permissions = models.JSONField(
        default=list,
        blank=True,
        help_text="List of permission strings",
    )
    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-joined_at"]
        unique_together = ["station", "user"]
        indexes = [
            models.Index(fields=["station", "is_active"]),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.role} @ {self.station.name}"

    def has_permission(self, perm):
        return perm in (self.permissions or [])
