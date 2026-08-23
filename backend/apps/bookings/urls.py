from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.bookings.views import AdminBookingViewSet, BookingViewSet

app_name = "bookings"

router = DefaultRouter()
# NOTE: "admin" must be registered before "" so that /bookings/admin/ is not
# captured by the generic <pk> pattern of the empty-prefix route set.
router.register("admin", AdminBookingViewSet, basename="admin-booking")
router.register("", BookingViewSet, basename="booking")

urlpatterns = [
    path("", include(router.urls)),
]
