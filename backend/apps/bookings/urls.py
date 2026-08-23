from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.bookings.views import AdminBookingViewSet, BookingViewSet

app_name = "bookings"

router = DefaultRouter()
router.register("", BookingViewSet, basename="booking")
router.register("admin", AdminBookingViewSet, basename="admin-booking")

urlpatterns = [
    path("", include(router.urls)),
]
