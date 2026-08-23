import django_filters

from apps.reviews.models import Review


class ReviewFilter(django_filters.FilterSet):
    station_id = django_filters.NumberFilter(field_name="station_id")
    rating = django_filters.NumberFilter(field_name="rating")
    driver_id = django_filters.NumberFilter(field_name="driver_id")

    class Meta:
        model = Review
        fields = ["station_id", "rating", "driver_id"]
