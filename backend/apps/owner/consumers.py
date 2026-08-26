import json

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class LiveOperationsConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if self.user is None or self.user.is_anonymous:
            await self.close()
            return

        if self.user.role not in ("station_owner", "admin"):
            await self.close()
            return

        self.station_ids = await self._get_owner_station_ids()
        if not self.station_ids:
            await self.close()
            return

        self.group_names = [f"owner_{sid}_live" for sid in self.station_ids]
        for group in self.group_names:
            await self.channel_layer.group_add(group, self.channel_name)

        await self.accept()
        await self.send_json({"type": "connected", "stations": self.station_ids})

    async def disconnect(self, code):
        for group in getattr(self, "group_names", []):
            await self.channel_layer.group_discard(group, self.channel_name)

    async def receive_json(self, content):
        msg_type = content.get("type")
        if msg_type == "ping":
            await self.send_json({"type": "pong"})

    async def charger_status_changed(self, event):
        await self.send_json({
            "type": "charger.status_changed",
            "charger_id": event["charger_id"],
            "station_id": event["station_id"],
            "status": event["status"],
        })

    async def session_started(self, event):
        await self.send_json({
            "type": "charging.session_started",
            "session_id": event["session_id"],
            "station_id": event["station_id"],
            "connector_id": event["connector_id"],
        })

    async def session_updated(self, event):
        await self.send_json({
            "type": "charging.session_updated",
            "session_id": event["session_id"],
            "station_id": event["station_id"],
            "progress": event.get("progress"),
        })

    async def session_completed(self, event):
        await self.send_json({
            "type": "charging.session_completed",
            "session_id": event["session_id"],
            "station_id": event["station_id"],
            "energy_kwh": event.get("energy_kwh"),
            "total_cost": event.get("total_cost"),
        })

    async def maintenance_created(self, event):
        await self.send_json({
            "type": "maintenance.created",
            "ticket_id": event["ticket_id"],
            "station_id": event["station_id"],
            "priority": event.get("priority"),
        })

    async def maintenance_updated(self, event):
        await self.send_json({
            "type": "maintenance.updated",
            "ticket_id": event["ticket_id"],
            "station_id": event["station_id"],
            "status": event.get("status"),
        })

    async def booking_created(self, event):
        await self.send_json({
            "type": "booking.created",
            "booking_id": event["booking_id"],
            "station_id": event["station_id"],
            "driver_email": event.get("driver_email"),
        })

    async def booking_updated(self, event):
        await self.send_json({
            "type": "booking.updated",
            "booking_id": event["booking_id"],
            "station_id": event["station_id"],
            "status": event.get("status"),
        })

    @database_sync_to_async
    def _get_owner_station_ids(self):
        from apps.stations.models import Station

        return list(
            Station.objects.filter(owner=self.user).values_list("id", flat=True)
        )
