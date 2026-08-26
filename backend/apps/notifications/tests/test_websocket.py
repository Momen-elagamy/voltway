import pytest

from channels.db import database_sync_to_async
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model

from config.ws_auth import JWTAuthMiddleware

User = get_user_model()

pytestmark = [pytest.mark.django_db(transaction=True)]


def _app():
    from apps.notifications.consumers import NotificationConsumer
    from django.urls import re_path

    return JWTAuthMiddleware(
        URLRouter([re_path(r"^ws/notifications/$", NotificationConsumer.as_asgi())])
    )


@database_sync_to_async
def _make_user(email):
    return User.objects.create_user(email=email, password="testpass123")


async def _login(user):
    from apps.accounts.authentication import issue_token_pair

    return (await database_sync_to_async(issue_token_pair)(user))["access"]


class TestNotificationConsumer:
    async def test_authenticated_connect_receives_unread(self):
        user = await _make_user("ws1@example.com")
        token = await _login(user)
        communicator = WebsocketCommunicator(_app(), f"/ws/notifications/?token={token}")
        connected, _ = await communicator.connect()
        assert connected

        greeting = await communicator.receive_json_from()
        assert greeting["type"] == "connected"
        assert greeting["unread_count"] >= 0

        await communicator.send_json_to({"type": "ping"})
        pong = await communicator.receive_json_from()
        assert pong["type"] == "pong"

        await communicator.disconnect()

    async def test_anonymous_rejected(self):
        communicator = WebsocketCommunicator(_app(), "/ws/notifications/")
        connected, _ = await communicator.connect()
        assert not connected

    async def test_garbage_token_rejected(self):
        communicator = WebsocketCommunicator(_app(), "/ws/notifications/?token=garbage")
        connected, _ = await communicator.connect()
        assert not connected

    async def test_push_on_notification_create(self):
        """Creating a notification pushes it over the live socket."""
        from apps.notifications.services import send_notification

        user = await _make_user("ws2@example.com")
        token = await _login(user)
        communicator = WebsocketCommunicator(_app(), f"/ws/notifications/?token={token}")
        await communicator.connect()
        await communicator.receive_json_from()  # connected greeting

        await database_sync_to_async(send_notification)(
            user, "general", "Hello WS", "Live push body"
        )

        event = await communicator.receive_json_from(timeout=5)
        assert event["type"] == "notification.new"
        assert event["notification"]["title"] == "Hello WS"

        await communicator.disconnect()
