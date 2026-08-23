from django.conf import settings
from django.db import models

from apps.vehicles.models import ConnectorType


class StationStatus(models.TextChoices):
    PENDING_REVIEW = "pending_review", "Pending Review"
    ACTIVE = "active", "Active"
    INACTIVE = "inactive", "Inactive"
    MAINTENANCE = "maintenance", "Maintenance"


class ConnectorStatus(models.TextChoices):
    AVAILABLE = "available", "Available"
    OCCUPIED = "occupied", "Occupied"
    OFFLINE = "offline", "Offline"
    MAINTENANCE = "maintenance", "Maintenance"


class Station(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="stations",
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    address = models.CharField(max_length=300)
    city = models.CharField(max_length=100, db_index=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    status = models.CharField(
        max_length=20,
        choices=StationStatus.choices,
        default=StationStatus.PENDING_REVIEW,
        db_index=True,
    )
    opening_time = models.TimeField(blank=True, null=True)
    closing_time = models.TimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner"]),
            models.Index(fields=["city", "status"]),
        ]

    def __str__(self):
        return self.name


class Connector(models.Model):
    station = models.ForeignKey(
        Station,
        on_delete=models.CASCADE,
        related_name="connectors",
    )
    connector_type = models.CharField(max_length=20, choices=ConnectorType.choices)
    power_kw = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        help_text="Power in kW",
    )
    price_per_kwh = models.DecimalField(
        max_digits=6,
        decimal_places=4,
        help_text="Price per kWh",
    )
    status = models.CharField(
        max_length=20,
        choices=ConnectorStatus.choices,
        default=ConnectorStatus.AVAILABLE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-power_kw"]
        indexes = [
            models.Index(fields=["station", "status"]),
        ]

    def __str__(self):
        return f"{self.get_connector_type_display()} @ {self.station.name}"
