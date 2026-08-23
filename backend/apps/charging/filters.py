import django_filters

from apps.charging.models import ChargingSession


class ChargingSessionFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name="status")
    station_id = django_filters.NumberFilter(field_name="station_id")
    connector_id = django_filters.NumberFilter(field_name="connector_id")
    date_from = django_filters.DateFilter(field_name="start_time", lookup_expr="gte")
    date_to = django_filters.DateFilter(field_name="end_time", lookup_expr="lte")

    class Meta:
        model = ChargingSession
        fields = ["status", "station_id", "connector_id"]
