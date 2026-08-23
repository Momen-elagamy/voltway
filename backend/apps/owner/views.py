from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet, ViewSet

from apps.owner.permissions import IsStationOwner
from apps.owner.services import (
    get_charger_status_summary,
    get_dashboard_stats,
    get_payout_balance,
    get_revenue_chart_data,
    get_revenue_by_period,
    get_revenue_by_station,
    get_revenue_summary,
    generate_report,
)
from apps.owner.serializers import (
    ChargerStatusSummarySerializer,
    DashboardSerializer,
    PayoutBalanceSerializer,
    ReportSerializer,
    RevenueByPeriodSerializer,
    RevenueByStationSerializer,
    RevenueChartPointSerializer,
    RevenueSummarySerializer,
)


class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        stats = get_dashboard_stats(request.user)
        serializer = DashboardSerializer(stats)
        return Response(serializer.data)


class RevenueChartView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        days = int(request.query_params.get("days", 7))
        data = get_revenue_chart_data(request.user, days=days)
        serializer = RevenueChartPointSerializer(data, many=True)
        return Response(serializer.data)


class ChargerStatusSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        data = get_charger_status_summary(request.user)
        serializer = ChargerStatusSummarySerializer(data)
        return Response(serializer.data)


class RevenueSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        data = get_revenue_summary(request.user)
        serializer = RevenueSummarySerializer(data)
        return Response(serializer.data)


class RevenueDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        period = request.query_params.get("period", "daily")
        data = get_revenue_by_period(request.user, period=period)
        serializer = RevenueByPeriodSerializer(data, many=True)
        return Response(serializer.data)


class RevenueByStationView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        data = get_revenue_by_station(request.user)
        serializer = RevenueByStationSerializer(data, many=True)
        return Response(serializer.data)


class PayoutBalanceView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        data = get_payout_balance(request.user)
        serializer = PayoutBalanceSerializer(data)
        return Response(serializer.data)


class ReportView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]

    def get(self, request):
        report_type = request.query_params.get("type", "revenue")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        data = generate_report(request.user, report_type, start_date, end_date)
        serializer = ReportSerializer(data)
        return Response(serializer.data)
