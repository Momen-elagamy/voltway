from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.charging.models import ChargingSession
from apps.charging.serializers import ChargingSessionSerializer


class CustomerSessionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ChargingSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChargingSession.objects.select_related(
            'station', 'connector', 'driver', 'vehicle'
        ).filter(driver=self.request.user)


class AdminSessionViewSet(viewsets.ModelViewSet):
    serializer_class = ChargingSessionSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = ChargingSession.objects.select_related(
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


class SessionManagementViewSet(viewsets.GenericViewSet):
    permission_classes = [permissions.IsAuthenticated]
    queryset = ChargingSession.objects.all()
    serializer_class = ChargingSessionSerializer

    def get_queryset(self):
        return ChargingSession.objects.filter(driver=self.request.user)

    @action(detail=False, methods=["post"], url_path="start")
    def start_session(self, request):
        from apps.charging.services import start_session
        station_id = request.data.get("station_id")
        connector_id = request.data.get("connector_id")
        vehicle_id = request.data.get("vehicle_id")
        booking_id = request.data.get("booking_id")

        if not station_id or not connector_id:
            return Response(
                {"detail": "station_id and connector_id are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking = None
        if booking_id:
            from apps.bookings.models import Booking
            try:
                booking = Booking.objects.get(id=booking_id, driver=request.user)
            except Booking.DoesNotExist:
                return Response(
                    {"detail": "Booking not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

        try:
            session = start_session(
                driver=request.user,
                station_id=int(station_id),
                connector_id=int(connector_id),
                vehicle_id=vehicle_id,
                booking=booking,
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(ChargingSessionSerializer(session).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="stop")
    def stop_session(self, request, pk=None):
        from apps.charging.services import stop_session
        energy_kwh = request.data.get("energy_kwh")

        if energy_kwh is None:
            return Response(
                {"detail": "energy_kwh is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            session = stop_session(self.get_object().id, energy_kwh)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(ChargingSessionSerializer(session).data)

    @action(detail=True, methods=["post"], url_path="fail")
    def fail_session(self, request, pk=None):
        from apps.charging.services import fail_session
        reason = request.data.get("reason", "")

        try:
            session = fail_session(self.get_object().id, reason)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(ChargingSessionSerializer(session).data)
