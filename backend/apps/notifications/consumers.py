"""Real-time notification delivery over WebSocket.

Each authenticated user gets pushed messages on the `user_<id>` group.
"""
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class NotificationConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if self.user is None or self.user.is_anonymous:
            await self.close()
            return

        self.group_name = f"user_{self.user.pk}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        unread = await self._unread_count()
        await self.send_json({"type": "connected", "unread_count": unread})

    async def disconnect(self, code):
        group = getattr(self, "group_name", None)
        if group:
            await self.channel_layer.group_discard(group, self.channel_name)

    async def receive_json(self, content):
        if content.get("type") == "ping":
            await self.send_json({"type": "pong"})

    async def notification_new(self, event):
        await self.send_json(
            {
                "type": "notification.new",
                "notification": event["notification"],
                "unread_count": event["unread_count"],
            }
        )

    @database_sync_to_async
    def _unread_count(self):
        from apps.notifications.models import Notification

        return Notification.objects.filter(recipient=self.user, is_read=False).count()
