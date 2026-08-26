"""Production health check for Render.

Returns 200 when the application can reach its database (and Redis when a
REDIS_URL is configured). Never exposes credentials or internals.
"""
import logging

from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse

logger = logging.getLogger("voltway.health")


def health(request):
    checks = {"database": "ok", "cache": "ok"}
    status_code = 200

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception as exc:  # pragma: no cover - infra failure path
        logger.error("health.database_failed error=%s", exc.__class__.__name__)
        checks["database"] = "error"
        status_code = 503

    try:
        cache.set("voltway_health", "1", 10)
        if cache.get("voltway_health") != "1":
            raise RuntimeError("cache roundtrip mismatch")
    except Exception as exc:  # pragma: no cover
        # Redis being down must not take the whole API down (LocMem fallback
        # in development); report degraded but stay serving.
        logger.warning("health.cache_degraded error=%s", exc.__class__.__name__)
        checks["cache"] = "degraded"

    return JsonResponse({"status": "healthy" if status_code == 200 else "unhealthy",
                         "checks": checks}, status=status_code)
