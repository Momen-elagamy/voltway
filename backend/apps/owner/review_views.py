from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.reviews.models import Review
from apps.reviews.serializers import ReviewSerializer


class OwnerReviewViewSet(ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = ReviewSerializer
    search_fields = ["title", "comment", "driver__email"]
    ordering_fields = ["rating", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Review.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "driver", "charging_session")
        rating = self.request.query_params.get("rating")
        if rating:
            qs = qs.filter(rating=rating)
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

    @action(detail=False, methods=["get"], url_path="stats")
    def rating_stats(self, request):
        from django.db.models import Avg, Count
        qs = Review.objects.filter(station__owner=request.user)
        stats = qs.aggregate(avg_rating=Avg("rating"), total=Count("id"))
        counts = {
            row["rating"]: row["c"]
            for row in qs.values("rating").annotate(c=Count("id"))
        }
        distribution = {str(i): counts.get(i, 0) for i in range(1, 6)}
        return Response({
            "average_rating": round(float(stats["avg_rating"] or 0), 1),
            "total_reviews": stats["total"],
            "distribution": distribution,
        })
