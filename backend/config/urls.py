from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from config.health import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", health, name="health"),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/stations/", include("apps.stations.urls")),
    path("api/v1/vehicles/", include("apps.vehicles.urls")),
    path("api/v1/owner/", include("apps.owner.urls")),
    path("api/v1/bookings/", include("apps.bookings.urls")),
    path("api/v1/charging/", include("apps.charging.urls")),
    path("api/v1/pricing/", include("apps.pricing.urls")),
    path("api/v1/payments/", include("apps.payments.urls")),
    path("api/v1/reviews/", include("apps.reviews.urls")),
    path("api/v1/maintenance/", include("apps.maintenance.urls")),
    path("api/v1/staff/", include("apps.staff.urls")),
    path("api/v1/payouts/", include("apps.payouts.urls")),
    path("api/v1/fleets/", include("apps.fleets.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/disputes/", include("apps.disputes.urls")),
    path("api/v1/wallet/", include("apps.wallet.urls")),
    path("api/v1/admin/operations/", include("apps.operations.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

if settings.DEBUG:
    urlpatterns += [
        path(
            settings.MEDIA_URL.lstrip("/") + "<path:path>",
            serve,
            {"document_root": settings.MEDIA_ROOT},
        ),
    ]
