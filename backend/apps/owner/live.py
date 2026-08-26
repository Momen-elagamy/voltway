import logging

logger = logging.getLogger("voltway.live")


def broadcast_live(event_type, payload=None):
    """Push an event to every owner live-operations websocket group.

    Never raises: realtime updates are best-effort and must not break
    the request that produced them.
    """
    try:
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync

        station_id = (payload or {}).get("station_id")
        if station_id is None:
            return

        layer = get_channel_layer()
        if layer is None:
            return

        async_to_sync(layer.group_send)(
            f"owner_{station_id}_live",
            {"type": event_type, **(payload or {})},
        )
    except Exception:
        logger.debug("live.broadcast_failed event=%s", event_type, exc_info=True)


def broadcast_booking_created(booking):
    broadcast_live("booking.created", {
        "station_id": booking.station_id,
        "booking_id": booking.id,
        "driver_email": getattr(booking.driver, "email", ""),
    })


def broadcast_booking_updated(booking):
    broadcast_live("booking.updated", {
        "station_id": booking.station_id,
        "booking_id": booking.id,
        "status": booking.status,
    })


def broadcast_charger_status(station_id, charger_id, status):
    broadcast_live("charger.status.changed", {
        "station_id": station_id,
        "charger_id": charger_id,
        "status": status,
    })


def broadcast_session_event(event_type, session, extra=None):
    payload = {
        "session_id": session.id,
        "station_id": session.station_id,
        "connector_id": session.connector_id,
    }
    payload.update(extra or {})
    broadcast_live(event_type, payload)
