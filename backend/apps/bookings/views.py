from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.bookings.models import Booking
from apps.bookings.serializers import BookingSerializer, BookingCreateSerializer


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.select_related(
            'station', 'connector', 'driver', 'vehicle'
        ).filter(driver=self.request.user)

    def get_serializer_class(self):
        if self.action == 'create':
            return BookingCreateSerializer
        return BookingSerializer

    def create(self, request, *args, **kwargs):
        from apps.bookings.services import create_booking
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            booking = create_booking(
                driver=request.user,
                station_id=data["station"].id,
                connector_id=data["connector"].id,
                vehicle_id=data.get("vehicle").id if data.get("vehicle") else None,
                start_time=data["start_time"],
                notes=data.get("notes", ""),
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        from apps.bookings.services import cancel_booking
        try:
            booking = cancel_booking(self.get_object())
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(BookingSerializer(booking).data)

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        from apps.bookings.services import confirm_booking
        try:
            booking = confirm_booking(self.get_object())
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(BookingSerializer(booking).data)


class AdminBookingViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from apps.accounts.permissions import IsAdmin
        if not (self.request.user.role == "admin" or self.request.user.is_staff):
            return Booking.objects.none()

        qs = Booking.objects.select_related(
            "station", "connector", "driver", "vehicle"
        )
        status_filter = self.request.query_params.get("status")
        station_filter = self.request.query_params.get("station_id")
        driver_filter = self.request.query_params.get("driver_id")

        if status_filter:
            qs = qs.filter(status=status_filter)
        if station_filter:
            qs = qs.filter(station_id=station_filter)
        if driver_filter:
            qs = qs.filter(driver_id=driver_filter)

        return qs
