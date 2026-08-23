import django_filters

from apps.bookings.models import Booking


class BookingFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name="status")
    station_id = django_filters.NumberFilter(field_name="station_id")
    connector_id = django_filters.NumberFilter(field_name="connector_id")
    date_from = django_filters.DateFilter(field_name="start_time", lookup_expr="gte")
    date_to = django_filters.DateFilter(field_name="start_time", lookup_expr="lte")
    driver_id = django_filters.NumberFilter(field_name="driver_id")

    class Meta:
        model = Booking
        fields = ["status", "station_id", "connector_id", "driver_id"]
