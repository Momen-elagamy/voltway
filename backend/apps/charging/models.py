from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class SessionStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    IN_PROGRESS = "in_progress", "In Progress"
    COMPLETED = "completed", "Completed"
    FAILED = "failed", "Failed"
    CANCELLED = "cancelled", "Cancelled"


class ChargingSession(models.Model):
    booking = models.OneToOneField(
        "bookings.Booking",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="charging_session",
    )
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="charging_sessions",
    )
    connector = models.ForeignKey(
        "stations.Connector",
        on_delete=models.CASCADE,
        related_name="charging_sessions",
    )
    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="charging_sessions",
    )
    vehicle = models.ForeignKey(
        "vehicles.Vehicle",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="charging_sessions",
    )
    status = models.CharField(
        max_length=20,
        choices=SessionStatus.choices,
        default=SessionStatus.PENDING,
        db_index=True,
    )
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    energy_delivered_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    total_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    session_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    idle_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["station", "status"]),
            models.Index(fields=["driver", "status"]),
            models.Index(fields=["connector", "status"]),
            models.Index(fields=["start_time"]),
            models.Index(fields=["end_time"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(energy_delivered_kwh__gte=0),
                name="session_energy_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(total_cost__gte=0),
                name="session_cost_non_negative",
            ),
        ]

    def __str__(self):
        return f"Session #{self.pk} @ {self.station.name}"

    @property
    def duration_minutes(self):
        if self.start_time and self.end_time:
            delta = self.end_time - self.start_time
            return int(delta.total_seconds() / 60)
        return 0
