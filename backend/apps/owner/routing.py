from django.urls import re_path

from apps.owner import consumers

websocket_urlpatterns = [
    re_path(r"ws/owner/live/$", consumers.LiveOperationsConsumer.as_asgi()),
]
