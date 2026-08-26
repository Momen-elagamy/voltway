from rest_framework import permissions, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.pricing.models import OperatingHours, PricingRule
from apps.pricing.serializers import OperatingHoursSerializer, PricingRuleSerializer
from apps.pricing.services import resolve_price


# TODO: frontend pending
class PricingRuleViewSet(viewsets.ModelViewSet):
    serializer_class = PricingRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PricingRule.objects.filter(
            station__owner=self.request.user
        ).select_related("station")

    def perform_create(self, serializer):
        from apps.stations.models import Station
        station_id = self.request.data.get("station")
        station = Station.objects.get(id=station_id, owner=self.request.user)
        serializer.save(station=station)


# TODO: frontend pending
class OperatingHoursViewSet(viewsets.ModelViewSet):
    serializer_class = OperatingHoursSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return OperatingHours.objects.filter(
            station__owner=self.request.user
        ).select_related("station")

    def perform_create(self, serializer):
        from apps.stations.models import Station
        station_id = self.request.data.get("station")
        station = Station.objects.get(id=station_id, owner=self.request.user)
        serializer.save(station=station)


# TODO: frontend pending
@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def calculate_price(request):
    station_id = request.data.get("station_id")
    energy_kwh = request.data.get("energy_kwh")
    duration_minutes = request.data.get("duration_minutes", 0)

    if not station_id or energy_kwh is None:
        return Response(
            {"detail": "station_id and energy_kwh are required."},
            status=400,
        )

    from decimal import Decimal
    result = resolve_price(
        station_id=int(station_id),
        energy_kwh=Decimal(str(energy_kwh)),
        duration_minutes=int(duration_minutes),
    )
    return Response(result)
