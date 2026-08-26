from rest_framework import serializers

from apps.stations.models import Connector, Station


class StationReviewWriteSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    title = serializers.CharField(
        required=False, allow_blank=True, max_length=200, default="",
    )
    comment = serializers.CharField(required=False, allow_blank=True, default="")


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
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()

    class Meta:
        model = Station
        fields = [
            "id",
            "name",
            "address",
            "city",
            "latitude",
            "longitude",
            "image",
            "status",
            "connector_count",
            "owner_email",
            "avg_rating",
            "review_count",
            "is_favorite",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_is_favorite(self, obj):
        value = getattr(obj, "is_favorite_annotated", None)
        return bool(value) if value is not None else False

    def get_connector_count(self, obj):
        prefetched = getattr(obj, "_prefetched_objects_cache", {})
        if "connectors" in prefetched:
            return len(prefetched["connectors"])
        return obj.connectors.count()

    def get_avg_rating(self, obj):
        value = getattr(obj, "avg_rating_annotated", None)
        if value is None:
            return None
        return round(float(value), 2)

    def get_review_count(self, obj):
        count = getattr(obj, "review_count_annotated", None)
        if count is not None:
            return count
        return obj.reviews.count()


class StationDetailSerializer(serializers.ModelSerializer):
    connectors = ConnectorSerializer(many=True, read_only=True)
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()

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
            "image",
            "status",
            "opening_time",
            "closing_time",
            "connectors",
            "avg_rating",
            "review_count",
            "is_favorite",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "owner", "status", "created_at", "updated_at"]

    def get_is_favorite(self, obj):
        value = getattr(obj, "is_favorite_annotated", None)
        return bool(value) if value is not None else False

    def get_avg_rating(self, obj):
        value = getattr(obj, "avg_rating_annotated", None)
        if value is None:
            return None
        return round(float(value), 2)

    def get_review_count(self, obj):
        count = getattr(obj, "review_count_annotated", None)
        if count is not None:
            return count
        return obj.reviews.count()
