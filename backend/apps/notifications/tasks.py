import logging

from celery import shared_task
from celery.exceptions import MaxRetriesExceededError

logger = logging.getLogger("voltway.notifications")


@shared_task(
    bind=True,
    max_retries=5,
    default_retry_delay=10,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_backoff_max=600,
    retry_jitter=True,
)
def send_notification_task(self, recipient_id, notification_type, title, message,
                           related_booking_id=None, related_station_id=None,
                           related_session_id=None):
    from apps.notifications.services import send_notification_by_id

    try:
        notification = send_notification_by_id(
            recipient_id, notification_type, title, message,
            related_booking_id=related_booking_id,
            related_station_id=related_station_id,
            related_session_id=related_session_id,
        )
        logger.info("notification.sent id=%s recipient=%s", getattr(notification, "id", None), recipient_id)
        return notification.pk if notification else None
    except Exception as exc:
        try:
            raise self.retry(exc=exc)
        except MaxRetriesExceededError:
            logger.error(
                "notification.failed recipient=%s after retries", recipient_id, exc_info=True
            )
            return None


@shared_task(
    bind=True,
    max_retries=3,
    default_retry_delay=30,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_jitter=True,
)
def expire_stale_bookings_task(self):
    """Periodic: cancel pending / no-show confirmed bookings past their slot."""
    from apps.bookings.services import expire_stale_bookings

    cancelled, no_shows = expire_stale_bookings()
    logger.info("booking.expiry_task cancelled=%s no_show=%s", cancelled, no_shows)
    return {"cancelled": cancelled, "no_show": no_shows}
