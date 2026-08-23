from rest_framework import serializers


class DashboardSerializer(serializers.Serializer):
    total_stations = serializers.IntegerField()
    total_sessions = serializers.IntegerField()
    total_revenue = serializers.CharField()
    active_connectors = serializers.IntegerField()
    total_connectors = serializers.IntegerField()
    occupancy = serializers.IntegerField()
    average_rating = serializers.FloatField()
    charging_connectors = serializers.IntegerField()
    offline_connectors = serializers.IntegerField()
    maintenance_connectors = serializers.IntegerField()


class RevenueChartPointSerializer(serializers.Serializer):
    date = serializers.DateField()
    day = serializers.CharField(required=False)
    revenue = serializers.CharField()


class ChargerStatusSummarySerializer(serializers.Serializer):
    available = serializers.IntegerField()
    charging = serializers.IntegerField()
    offline = serializers.IntegerField()
    maintenance = serializers.IntegerField()


class RevenueSummarySerializer(serializers.Serializer):
    total_revenue = serializers.CharField()
    platform_fees = serializers.CharField()
    net_revenue = serializers.CharField()


class RevenueByPeriodSerializer(serializers.Serializer):
    date = serializers.DateField(required=False)
    period = serializers.CharField(required=False)
    revenue = serializers.CharField()


class RevenueByStationSerializer(serializers.Serializer):
    station_id = serializers.IntegerField()
    station_name = serializers.CharField()
    revenue = serializers.CharField()


class PayoutBalanceSerializer(serializers.Serializer):
    available_balance = serializers.CharField()
    pending = serializers.CharField()
    paid = serializers.CharField()
    total_earned = serializers.CharField()


class ReportSerializer(serializers.Serializer):
    report_type = serializers.CharField()
    generated_at = serializers.CharField()
    total_sessions = serializers.IntegerField()
    total_energy_kwh = serializers.CharField()
    total_revenue = serializers.CharField()
    by_station = serializers.ListField(child=serializers.DictField(), required=False)
    total_connectors = serializers.IntegerField(required=False)
    by_status = serializers.DictField(required=False)
    total_tickets = serializers.IntegerField(required=False)
