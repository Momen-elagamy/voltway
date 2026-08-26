"""Channels middleware: authenticate WebSockets with SimpleJWT.

Browsers cannot set an Authorization header on WebSocket connections, so the
SPA passes the access token as a `?token=` query parameter (or a raw
Authorization header when a non-browser client connects). Without this, every
WS connection was authenticated as Anonymous and closed by the consumers.
"""

from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from rest_framework_simplejwt.authentication import JWTAuthentication


@database_sync_to_async
def _user_from_token(token):
    from apps.accounts.authentication import VoltWayJWTAuthentication

    auth = VoltWayJWTAuthentication()
    validated = auth.get_validated_token(token)
    return auth.get_user(validated)


class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        token = None

        headers = dict(scope.get("headers", []))
        auth_header = headers.get(b"authorization")
        if auth_header:
            parts = auth_header.decode().split()
            if len(parts) == 2 and parts[0].lower() == "bearer":
                token = parts[1]

        if not token:
            params = parse_qs(scope.get("query_string", b"").decode())
            token = (params.get("token") or [None])[0]

        if token:
            try:
                scope["user"] = await _user_from_token(token)
            except Exception:
                pass  # stay anonymous; consumers decide whether to close

        return await super().__call__(scope, receive, send)
