import json
import logging

from channels.generic.websocket import AsyncWebsocketConsumer

logger = logging.getLogger("goldshop")


class GoldPriceConsumer(AsyncWebsocketConsumer):
    GROUP_NAME = "gold_price"

    async def connect(self):
        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.accept()
        logger.info(f"WebSocket connected: {self.channel_name}")

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)
        logger.info(f"WebSocket disconnected: {self.channel_name}")

    # این متد توسط Celery task صدا زده میشه
    async def price_update(self, event):
        await self.send(text_data=json.dumps({
            "type":  "price_update",
            "price": event["price"],
        }))
