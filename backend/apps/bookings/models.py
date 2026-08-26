from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


class BookingStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    CONFIRMED = "confirmed", "Confirmed"
    ACTIVE = "active", "Active"
    COMPLETED = "completed", "Completed"
    CANCELLED = "cancelled", "Cancelled"
    NO_SHOW = "no_show", "No Show"


class Booking(models.Model):
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    connector = models.ForeignKey(
        "stations.Connector",
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    vehicle = models.ForeignKey(
        "vehicles.Vehicle",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings",
    )
    start_time = models.DateTimeField()
    end_time = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=BookingStatus.choices,
        default=BookingStatus.PENDING,
        db_index=True,
    )
    energy_delivered_kwh = models.DecimalField(
        max_digits=8,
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
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-start_time"]
        indexes = [
            models.Index(fields=["station", "status"]),
            models.Index(fields=["driver", "status"]),
            models.Index(fields=["connector", "status"]),
            models.Index(fields=["start_time"]),
        ]
        constraints = [
            # NOTE: no start/end ordering constraint here on purpose —
            # start_time is the *requested slot*, while end_time records when
            # charging actually finished (drivers may arrive early, so
            # end_time can legitimately precede the nominal slot start).
            models.CheckConstraint(
                condition=models.Q(energy_delivered_kwh__gte=0),
                name="booking_energy_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(total_cost__gte=0),
                name="booking_cost_non_negative",
            ),
        ]

    def __str__(self):
        return f"Booking #{self.pk} - {self.driver.email} @ {self.station.name}"
