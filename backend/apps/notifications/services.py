def send_notification(recipient, notification_type, title, message,
                      related_booking=None, related_station=None, related_session=None):
    from apps.notifications.models import Notification
    return Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        related_booking=related_booking,
        related_station=related_station,
        related_session=related_session,
    )
