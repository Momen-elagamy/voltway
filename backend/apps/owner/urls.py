from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.owner.booking_views import OwnerBookingViewSet
from apps.owner.maintenance_views import OwnerMaintenanceViewSet
from apps.owner.pricing_views import OwnerPricingViewSet
from apps.owner.payout_views import OwnerPayoutViewSet
from apps.owner.review_views import OwnerReviewViewSet
from apps.owner.schedule_views import OwnerScheduleViewSet
from apps.owner.session_views import OwnerSessionViewSet
from apps.owner.staff_views import OwnerStaffViewSet
from apps.owner.station_views import OwnerChargerViewSet, OwnerStationViewSet
from apps.owner.views import (
    ChargerStatusSummaryView,
    DashboardView,
    PayoutBalanceView,
    ReportView,
    RevenueByStationView,
    RevenueChartView,
    RevenueDetailView,
    RevenueSummaryView,
)

app_name = "owner"

router = DefaultRouter()
router.register("stations", OwnerStationViewSet, basename="owner-station")
router.register("chargers", OwnerChargerViewSet, basename="owner-charger")
router.register("bookings", OwnerBookingViewSet, basename="owner-booking")
router.register("sessions", OwnerSessionViewSet, basename="owner-session")
router.register("pricing", OwnerPricingViewSet, basename="owner-pricing")
router.register("schedule", OwnerScheduleViewSet, basename="owner-schedule")
router.register("payouts", OwnerPayoutViewSet, basename="owner-payout")
router.register("maintenance", OwnerMaintenanceViewSet, basename="owner-maintenance")
router.register("staff", OwnerStaffViewSet, basename="owner-staff")
router.register("reviews", OwnerReviewViewSet, basename="owner-review")

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("revenue/chart/", RevenueChartView.as_view(), name="revenue-chart"),
    path("revenue/summary/", RevenueSummaryView.as_view(), name="revenue-summary"),
    path("revenue/detail/", RevenueDetailView.as_view(), name="revenue-detail"),
    path("revenue/by-station/", RevenueByStationView.as_view(), name="revenue-by-station"),
    path("chargers/status-summary/", ChargerStatusSummaryView.as_view(), name="charger-status"),
    path("payouts/balance/", PayoutBalanceView.as_view(), name="payout-balance"),
    path("reports/", ReportView.as_view(), name="reports"),
    path("", include(router.urls)),
]
