from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


class Review(models.Model):
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    charging_session = models.OneToOneField(
        "charging.ChargingSession",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="review",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        db_index=True,
    )
    title = models.CharField(max_length=200, blank=True)
    comment = models.TextField(blank=True)
    owner_response = models.TextField(blank=True)
    owner_responded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["station", "rating"]),
            models.Index(fields=["driver"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["station", "driver"],
                name="uniq_review_per_station_driver",
            ),
        ]

    def __str__(self):
        return f"Review #{self.pk} - {self.rating}/5 @ {self.station.name}"
