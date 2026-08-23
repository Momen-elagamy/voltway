from rest_framework import serializers

from apps.stations.models import Connector, Station


class ConnectorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Connector
        fields = [
            "id",
            "connector_type",
            "power_kw",
            "price_per_kwh",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class StationListSerializer(serializers.ModelSerializer):
    connector_count = serializers.SerializerMethodField()
    owner_email = serializers.CharField(source='owner.email', read_only=True)

    class Meta:
        model = Station
        fields = [
            "id",
            "name",
            "address",
            "city",
            "latitude",
            "longitude",
            "status",
            "connector_count",
            "owner_email",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_connector_count(self, obj):
        return obj.connectors.count()


class StationDetailSerializer(serializers.ModelSerializer):
    connectors = ConnectorSerializer(many=True, read_only=True)

    class Meta:
        model = Station
        fields = [
            "id",
            "owner",
            "name",
            "description",
            "address",
            "city",
            "latitude",
            "longitude",
            "status",
            "opening_time",
            "closing_time",
            "connectors",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "owner", "status", "created_at", "updated_at"]
