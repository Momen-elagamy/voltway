from django.conf import settings
from django.db import models


class NotificationType(models.TextChoices):
    BOOKING_CREATED = "booking_created", "Booking Created"
    BOOKING_CONFIRMED = "booking_confirmed", "Booking Confirmed"
    BOOKING_CANCELLED = "booking_cancelled", "Booking Cancelled"
    BOOKING_EXPIRED = "booking_expired", "Booking Expired"
    BOOKING_NO_SHOW = "booking_no_show", "Booking No-Show"
    CHARGING_STARTED = "charging_started", "Charging Started"
    CHARGING_COMPLETED = "charging_completed", "Charging Completed"
    PAYMENT_SUCCESSFUL = "payment_successful", "Payment Successful"
    PAYMENT_FAILED = "payment_failed", "Payment Failed"
    MAINTENANCE_CREATED = "maintenance_created", "Maintenance Created"
    MAINTENANCE_UPDATED = "maintenance_updated", "Maintenance Updated"
    PAYOUT_REQUESTED = "payout_requested", "Payout Requested"
    PAYOUT_COMPLETED = "payout_completed", "Payout Completed"
    REVIEW_RECEIVED = "review_received", "Review Received"
    STATION_APPROVED = "station_approved", "Station Approved"
    DISPUTE_OPENED = "dispute_opened", "Dispute Opened"
    DISPUTE_RESOLVED = "dispute_resolved", "Dispute Resolved"
    GENERAL = "general", "General"


class Notification(models.Model):
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=30,
        choices=NotificationType.choices,
        default=NotificationType.GENERAL,
        db_index=True,
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False, db_index=True)
    related_booking = models.ForeignKey(
        "bookings.Booking",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications",
    )
    related_station = models.ForeignKey(
        "stations.Station",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications",
    )
    related_session = models.ForeignKey(
        "charging.ChargingSession",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read"]),
            models.Index(fields=["notification_type"]),
        ]

    def __str__(self):
        return f"{self.title} -> {self.recipient.email}"


class NotificationTemplate(models.Model):
    """Admin-editable title/message templates, keyed by notification type.

    Templates support {placeholder} interpolation via str.format.
    """

    key = models.CharField(max_length=30, unique=True)
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_active = models.BooleanField(default=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_notification_templates",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return f"Template<{self.key}>"


class NotificationPreference(models.Model):
    """Per-user mute list. Types listed here never create notifications."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notification_preference",
    )
    muted_types = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Notification Preferences"

    def __str__(self):
        return f"Preferences of {self.user.email}"
