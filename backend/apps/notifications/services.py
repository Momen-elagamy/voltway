import logging

from django.db import transaction

logger = logging.getLogger("voltway.notifications")


def _render_template(notification_type, context, fallback_title, fallback_message):
    """Resolve title/message from an active admin template when available."""
    try:
        from apps.notifications.models import NotificationTemplate

        template = NotificationTemplate.objects.filter(
            key=notification_type, is_active=True
        ).first()
    except Exception:
        logger.debug("notification.template_lookup_failed", exc_info=True)
        template = None

    if template:
        safe_context = {
            "title": fallback_title,
            "message": fallback_message,
        }
        for k, v in (context or {}).items():
            safe_context[k] = "" if v is None else v
        try:
            return (
                template.title.format(**safe_context),
                template.message.format(**safe_context),
            )
        except (KeyError, IndexError):
            logger.warning("notification.template_render_failed key=%s", notification_type)

    return fallback_title, fallback_message


def _type_enabled(recipient, notification_type):
    try:
        from apps.notifications.models import NotificationPreference

        pref = NotificationPreference.objects.filter(user=recipient).first()
        if pref and notification_type in (pref.muted_types or []):
            return False
    except Exception:
        logger.debug("notification.preference_check_failed", exc_info=True)
    return True


def _push_ws(notification):
    """Best-effort WebSocket push; never breaks the caller."""
    try:
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync

        layer = get_channel_layer()
        if layer is None:
            return
        unread = notification.__class__.objects.filter(
            recipient_id=notification.recipient_id, is_read=False
        ).count()
        async_to_sync(layer.group_send)(
            f"user_{notification.recipient_id}",
            {
                "type": "notification.new",
                "notification": {
                    "id": notification.pk,
                    "notification_type": notification.notification_type,
                    "title": notification.title,
                    "message": notification.message,
                    "is_read": False,
                    "created_at": notification.created_at.isoformat()
                    if notification.created_at
                    else None,
                },
                "unread_count": unread,
            },
        )
    except Exception:
        logger.debug("notification.ws_push_failed", exc_info=True)


@transaction.atomic
def send_notification(recipient, notification_type, title, message,
                      related_booking=None, related_station=None,
                      related_session=None, context=None):
    from apps.notifications.models import Notification

    if not _type_enabled(recipient, notification_type):
        return None

    title, message = _render_template(notification_type, context, title, message)
    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        related_booking=related_booking,
        related_station=related_station,
        related_session=related_session,
    )
    _push_ws(notification)
    return notification


def send_notification_by_id(recipient_id, notification_type, title, message,
                            related_booking_id=None, related_station_id=None,
                            related_session_id=None, context=None):
    """Send a notification resolving users/objects by primary key.

    Silently skips if the recipient no longer exists (e.g. deleted while the
    task sat in the queue).
    """
    from django.contrib.auth import get_user_model

    User = get_user_model()
    try:
        recipient = User.objects.get(pk=recipient_id)
    except User.DoesNotExist:
        logger.warning("notification.skipped recipient=%s not found", recipient_id)
        return None

    related_booking = related_session = related_station = None
    if related_booking_id:
        from apps.bookings.models import Booking
        related_booking = Booking.objects.filter(pk=related_booking_id).first()
    if related_station_id:
        from apps.stations.models import Station
        related_station = Station.objects.filter(pk=related_station_id).first()
    if related_session_id:
        from apps.charging.models import ChargingSession
        related_session = ChargingSession.objects.filter(pk=related_session_id).first()

    return send_notification(
        recipient, notification_type, title, message,
        related_booking=related_booking,
        related_station=related_station,
        related_session=related_session,
        context=context,
    )