import os

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from django.core.asgi import get_asgi_application
from django.urls import re_path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

django_asgi_app = get_asgi_application()

from apps.notifications import consumers as notification_consumers  # noqa: E402
from config.ws_auth import JWTAuthMiddleware  # noqa: E402
from apps.owner.routing import websocket_urlpatterns  # noqa: E402

websocket_urlpatterns = websocket_urlpatterns + [
    re_path(r"ws/notifications/$", notification_consumers.NotificationConsumer.as_asgi()),
]

application = ProtocolTypeRouter(
    {
        "http": django_asgi_app,
        # AuthMiddlewareStack resolves session users (admin site, tests);
        # JWTAuthMiddleware layers token auth on top for the SPA.
        "websocket": AuthMiddlewareStack(JWTAuthMiddleware(URLRouter(websocket_urlpatterns))),
    }
)
