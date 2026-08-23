from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.reviews.views import AdminReviewViewSet, CustomerReviewViewSet

app_name = "reviews"

router = DefaultRouter()
router.register("my", CustomerReviewViewSet, basename="customer-review")
router.register("admin", AdminReviewViewSet, basename="admin-review")

urlpatterns = [
    path("", include(router.urls)),
]
