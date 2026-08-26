from django.core.validators import MinValueValidator
from django.db import models


class PricingType(models.TextChoices):
    BASE = "base", "Base"
    PEAK = "peak", "Peak"
    WEEKEND = "weekend", "Weekend"
    HOLIDAY = "holiday", "Holiday"
    OFF_PEAK = "off_peak", "Off-Peak"


class PricingRule(models.Model):
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="pricing_rules",
    )
    name = models.CharField(max_length=100)
    pricing_type = models.CharField(
        max_length=20,
        choices=PricingType.choices,
        default=PricingType.BASE,
        db_index=True,
    )
    price_per_kwh = models.DecimalField(
        max_digits=8,
        decimal_places=4,
        validators=[MinValueValidator(0)],
    )
    idle_fee_per_minute = models.DecimalField(
        max_digits=8,
        decimal_places=4,
        default=0,
        validators=[MinValueValidator(0)],
    )
    session_fee = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    is_active = models.BooleanField(default=True)
    priority = models.PositiveIntegerField(
        default=0,
        help_text="Higher priority rules override lower ones",
    )
    valid_from = models.DateTimeField(null=True, blank=True)
    valid_to = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-priority", "pricing_type"]
        indexes = [
            models.Index(fields=["station", "is_active"]),
            models.Index(fields=["pricing_type"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(valid_from__isnull=True)
                | models.Q(valid_to__isnull=True)
                | models.Q(valid_to__gt=models.F("valid_from")),
                name="pricing_rule_valid_range",
            ),
            models.CheckConstraint(
                condition=models.Q(price_per_kwh__gte=0),
                name="pricing_rule_price_non_negative",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ${self.price_per_kwh}/kWh ({self.pricing_type})"


class DayOfWeek(models.TextChoices):
    MONDAY = "monday", "Monday"
    TUESDAY = "tuesday", "Tuesday"
    WEDNESDAY = "wednesday", "Wednesday"
    THURSDAY = "thursday", "Thursday"
    FRIDAY = "friday", "Friday"
    SATURDAY = "saturday", "Saturday"
    SUNDAY = "sunday", "Sunday"


class OperatingHours(models.Model):
    station = models.ForeignKey(
        "stations.Station",
        on_delete=models.CASCADE,
        related_name="operating_hours",
    )
    day_of_week = models.CharField(
        max_length=10,
        choices=DayOfWeek.choices,
        db_index=True,
    )
    open_time = models.TimeField()
    close_time = models.TimeField()
    is_closed = models.BooleanField(
        default=False,
        help_text="Mark as closed for this day",
    )
    peak_start = models.TimeField(
        null=True,
        blank=True,
        help_text="Peak hours start time",
    )
    peak_end = models.TimeField(
        null=True,
        blank=True,
        help_text="Peak hours end time",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["day_of_week"]
        unique_together = ["station", "day_of_week"]
        indexes = [
            models.Index(fields=["station", "day_of_week"]),
        ]

    def __str__(self):
        status = "Closed" if self.is_closed else f"{self.open_time} - {self.close_time}"
        return f"{self.get_day_of_week_display()}: {status}"
