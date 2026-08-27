from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from apps.accounts.permissions import IsAdmin
from apps.reviews.models import Review
from apps.reviews.serializers import ReviewCreateSerializer, ReviewSerializer


class CustomerReviewViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Review.objects.filter(
            driver=self.request.user
        ).select_related("station", "driver", "charging_session")

    def get_serializer_class(self):
        if self.action == "create":
            return ReviewCreateSerializer
        return ReviewSerializer

    def perform_create(self, serializer):
        review = serializer.save(driver=self.request.user)
        station = Review.objects.select_related("station__owner").get(pk=review.pk).station
        try:
            from apps.notifications.tasks import send_notification_task
            send_notification_task.delay(
                station.owner_id,
                "review_received",
                "New review received",
                f"{self.request.user.email} left a {review.rating}/5 review on {station.name}.",
                related_station=station.pk,
            )
        except Exception:
            pass


class AdminReviewViewSet(ReadOnlyModelViewSet):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Review.objects.select_related("station", "driver", "charging_session")

        station_filter = self.request.query_params.get("station_id")
        rating_filter = self.request.query_params.get("rating")
        driver_filter = self.request.query_params.get("driver_id")

        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if rating_filter:
            qs = qs.filter(rating=rating_filter)
        if driver_filter:
            qs = qs.filter(driver_id=driver_filter)

        return qs

    @action(detail=True, methods=["post"], url_path="respond")
    def respond_to_review(self, request, pk=None):
        review = self.get_object()
        response_text = request.data.get("response")
        if not response_text:
            return Response(
                {"detail": "Response text is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        review.owner_response = response_text
        review.owner_responded_at = timezone.now()
        review.save(update_fields=["owner_response", "owner_responded_at", "updated_at"])
        return Response(ReviewSerializer(review).data)
