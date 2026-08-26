from django.core.cache import cache
from django.db.models import Avg, Count, Exists, OuterRef
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.reviews.models import Review
from apps.reviews.serializers import ReviewSerializer
from apps.stations.filters import StationFilter
from apps.stations.models import FavoriteStation, Station, StationStatus
from apps.stations.permissions import StationPermission
from apps.stations.serializers import (
    StationDetailSerializer,
    StationListSerializer,
    StationReviewWriteSerializer,
)

CITIES_CACHE_KEY = "stations:cities:v1"
CITIES_CACHE_TTL = 300

MAX_STATION_REVIEWS = 50


def invalidate_cities_cache():
    cache.delete(CITIES_CACHE_KEY)


class StationViewSet(viewsets.ModelViewSet):
    permission_classes = [StationPermission]
    filterset_class = StationFilter
    search_fields = ["name", "description", "address"]
    ordering_fields = ["name", "city", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = (
            Station.objects.select_related("owner")
            .prefetch_related("connectors")
            .annotate(
                avg_rating_annotated=Avg("reviews__rating"),
                review_count_annotated=Count("reviews"),
            )
        )
        if self.request.user.is_authenticated:
            favorite_exists = FavoriteStation.objects.filter(
                user=self.request.user, station=OuterRef("pk")
            )
            qs = qs.annotate(is_favorite_annotated=Exists(favorite_exists))
            if self.request.user.role in ("station_owner", "admin"):
                return qs
        return qs.exclude(status=StationStatus.PENDING_REVIEW)

    def get_serializer_class(self):
        if self.action == "list":
            return StationListSerializer
        return StationDetailSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
        invalidate_cities_cache()

    def perform_update(self, serializer):
        serializer.save()
        invalidate_cities_cache()

    def perform_destroy(self, instance):
        instance.delete()
        invalidate_cities_cache()

    @action(
        detail=True,
        methods=["post", "delete"],
        permission_classes=[AllowAny],
    )
    def favorite(self, request, pk=None):
        """Add/remove a favorite. POST -> favorite, DELETE -> unfavorite."""
        station = self.get_object()
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if request.method == "POST":
            _, created = FavoriteStation.objects.get_or_create(
                user=request.user, station=station
            )
            return Response(
                {"is_favorite": True, "created": created},
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
            )
        deleted, _ = FavoriteStation.objects.filter(
            user=request.user, station=station
        ).delete()
        return Response({"is_favorite": False, "deleted": bool(deleted)})

    @action(
        detail=False,
        methods=["get"],
        url_path="favorites",
        permission_classes=[AllowAny],
    )
    def my_favorites(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        favorites = (
            Station.objects.filter(favorited_by__user=request.user)
            .select_related("owner")
            .prefetch_related("connectors")
            .annotate(
                avg_rating_annotated=Avg("reviews__rating"),
                review_count_annotated=Count("reviews"),
                is_favorite_annotated=Exists(
                    FavoriteStation.objects.filter(
                        user=request.user, station=OuterRef("pk")
                    )
                ),
            )
        )
        serializer = StationListSerializer(favorites, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], permission_classes=[AllowAny])
    def cities(self, request):
        data = cache.get(CITIES_CACHE_KEY)
        if data is None:
            rows = (
                Station.objects.exclude(status=StationStatus.PENDING_REVIEW)
                .values("city")
                .annotate(station_count=Count("id"))
                .order_by("city")
            )
            data = [
                {"city": row["city"], "station_count": row["station_count"]}
                for row in rows
                if row["city"]
            ]
            cache.set(CITIES_CACHE_KEY, data, CITIES_CACHE_TTL)
        return Response(data)

    @action(
        detail=True,
        methods=["get", "post"],
        url_path="reviews",
        permission_classes=[AllowAny],
    )
    def station_reviews(self, request, pk=None):
        station = self.get_object()

        if request.method == "GET":
            reviews = (
                Review.objects.filter(station=station)
                .select_related("driver")
                .order_by("-created_at")[:MAX_STATION_REVIEWS]
            )
            return Response(
                ReviewSerializer(reviews, many=True, context={"request": request}).data
            )

        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication required to rate a station."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        payload = {
            key: request.data[key] for key in ("rating", "title", "comment") if key in request.data
        }
        serializer = StationReviewWriteSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        review, created = Review.objects.update_or_create(
            station=station,
            driver=request.user,
            defaults={
                "rating": serializer.validated_data["rating"],
                "title": serializer.validated_data["title"],
                "comment": serializer.validated_data["comment"],
            },
        )
        return Response(
            ReviewSerializer(review, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
