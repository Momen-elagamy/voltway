from django.conf import settings
from django.db import models


class Fleet(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="fleets",
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class FleetVehicle(models.Model):
    fleet = models.ForeignKey(
        Fleet,
        on_delete=models.CASCADE,
        related_name="fleet_vehicles",
    )
    vehicle = models.ForeignKey(
        "vehicles.Vehicle",
        on_delete=models.CASCADE,
        related_name="fleet_assignments",
    )
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["fleet", "vehicle"]
        ordering = ["-added_at"]

    def __str__(self):
        return f"{self.vehicle} in {self.fleet}"


class FleetMember(models.Model):
    class MemberRole(models.TextChoices):
        MANAGER = "manager", "Manager"
        OPERATOR = "operator", "Operator"
        VIEWER = "viewer", "Viewer"

    fleet = models.ForeignKey(
        Fleet,
        on_delete=models.CASCADE,
        related_name="members",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="fleet_memberships",
    )
    role = models.CharField(
        max_length=20,
        choices=MemberRole.choices,
        default=MemberRole.VIEWER,
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["fleet", "user"]
        ordering = ["-joined_at"]

    def __str__(self):
        return f"{self.user.email} ({self.role}) in {self.fleet}"
