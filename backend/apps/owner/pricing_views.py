from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.pricing.models import PricingRule
from apps.pricing.serializers import PricingRuleSerializer


class OwnerPricingViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = PricingRuleSerializer

    def get_queryset(self):
        return PricingRule.objects.filter(
            station__owner=self.request.user
        ).select_related("station")

    def perform_create(self, serializer):
        from django.http import Http404

        from apps.stations.models import Station
        try:
            station = Station.objects.get(id=self.request.data.get("station"), owner=self.request.user)
        except (Station.DoesNotExist, TypeError, ValueError):
            raise Http404("Station not found or does not belong to you.")
        serializer.save(station=station)
