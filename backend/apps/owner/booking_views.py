from rest_framework import permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.bookings.models import Booking
from apps.bookings.serializers import BookingSerializer


class OwnerBookingViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = BookingSerializer
    search_fields = ["driver__email", "notes"]
    ordering_fields = ["start_time", "status", "created_at"]
    ordering = ["-start_time"]

    def get_queryset(self):
        qs = Booking.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "connector", "driver", "vehicle")

        status_filter = self.request.query_params.get("status")
        station_filter = self.request.query_params.get("station_id")
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if date_from:
            qs = qs.filter(start_time__date__gte=date_from)
        if date_to:
            qs = qs.filter(start_time__date__lte=date_to)

        return qs

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        from apps.bookings.services import confirm_booking
        booking = self.get_object()
        try:
            booking = confirm_booking(booking)
        except ValueError as e:
            return Response(
                {"detail": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(BookingSerializer(booking).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        from apps.bookings.services import cancel_booking
        booking = self.get_object()
        try:
            booking = cancel_booking(booking)
        except ValueError as e:
            return Response(
                {"detail": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(BookingSerializer(booking).data)

    @action(detail=True, methods=["post"])
    def mark_no_show(self, request, pk=None):
        from apps.bookings.services import mark_no_show
        booking = self.get_object()
        try:
            booking = mark_no_show(booking)
        except ValueError as e:
            return Response(
                {"detail": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(BookingSerializer(booking).data)
