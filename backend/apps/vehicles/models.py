from django.conf import settings
from django.db import models


class ConnectorType(models.TextChoices):
    CCS = "ccs", "CCS (Combined Charging System)"
    CHADEMO = "chademo", "CHAdeMO"
    TYPE2 = "type2", "Type 2 (Mennekes)"
    TESLA = "tesla", "Tesla (NACS)"
    TYPE1 = "type1", "Type 1 (J1772)"


class Vehicle(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="vehicles",
    )
    make = models.CharField(max_length=100)
    model_name = models.CharField(max_length=100)
    year = models.PositiveIntegerField()
    battery_capacity = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        help_text="Capacity in kWh",
    )
    license_plate = models.CharField(max_length=20, unique=True, db_index=True)
    connector_type = models.CharField(max_length=20, choices=ConnectorType.choices)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner"]),
        ]

    def __str__(self):
        return f"{self.year} {self.make} {self.model_name}"
