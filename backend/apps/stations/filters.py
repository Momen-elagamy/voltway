import django_filters

from apps.stations.models import Station


class StationFilter(django_filters.FilterSet):
    city = django_filters.CharFilter(lookup_expr="iexact")
    status = django_filters.CharFilter(lookup_expr="iexact")
    connector_type = django_filters.CharFilter(field_name="connectors__connector_type", lookup_expr="iexact")

    class Meta:
        model = Station
        fields = ["city", "status", "connector_type"]
