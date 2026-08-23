from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.models import OwnerApplication
from apps.accounts.permissions import IsAdmin, IsCustomer, IsStationOwnerRole
from apps.accounts.serializers import (
    OwnerApplicationAdminSerializer,
    OwnerApplicationSerializer,
    OwnerRegisterSerializer,
    RegisterSerializer,
    UserSerializer,
)
from apps.bookings.models import Booking
from apps.charging.models import ChargingSession
from apps.stations.models import Station
from apps.vehicles.models import Vehicle


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


# ---- Owner auth views ----


class OwnerTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if self.user.role != "station_owner":
            raise serializers.ValidationError(
                {"detail": "This account is not a station owner."}
            )
        return data


class OwnerRegisterView(generics.CreateAPIView):
    serializer_class = OwnerRegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
            },
            status=status.HTTP_201_CREATED,
        )


class OwnerLoginView(TokenObtainPairView):
    serializer_class = OwnerTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]


class OwnerOnboardingView(generics.RetrieveUpdateAPIView):
    serializer_class = OwnerApplicationSerializer
    permission_classes = [permissions.IsAuthenticated, IsStationOwnerRole]

    def get_object(self):
        application, _ = OwnerApplication.objects.get_or_create(
            user=self.request.user,
            defaults={
                "business_name": "",
                "business_type": "",
                "business_phone": "",
                "business_address": "",
                "business_city": "",
            },
        )
        return application

    def update(self, request, *args, **kwargs):
        application = self.get_object()
        if application.status == "approved":
            return Response(
                {"detail": "Application is already approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(application, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save(status="pending")
        return Response(serializer.data)


class OwnerApplicationStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStationOwnerRole]

    def get(self, request):
        try:
            application = OwnerApplication.objects.get(user=request.user)
        except OwnerApplication.DoesNotExist:
            return Response(
                {"has_application": False, "status": None},
                status=status.HTTP_200_OK,
            )
        return Response(
            {
                "has_application": True,
                "status": application.status,
                "rejection_reason": application.rejection_reason,
            },
            status=status.HTTP_200_OK,
        )


# ---- Admin: owner application management ----


class AdminOwnerApplicationListView(generics.ListAPIView):
    serializer_class = OwnerApplicationAdminSerializer
    permission_classes = [IsAdmin]
    queryset = OwnerApplication.objects.select_related("user").all()

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class AdminOwnerApplicationActionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            application = OwnerApplication.objects.get(pk=pk)
        except OwnerApplication.DoesNotExist:
            return Response(
                {"detail": "Application not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        action = request.data.get("action")
        if action == "approve":
            application.status = "approved"
            application.reviewed_at = timezone.now()
            application.save(update_fields=["status", "reviewed_at", "updated_at"])
        elif action == "reject":
            reason = request.data.get("rejection_reason", "")
            application.status = "rejected"
            application.rejection_reason = reason
            application.reviewed_at = timezone.now()
            application.save(
                update_fields=[
                    "status",
                    "rejection_reason",
                    "reviewed_at",
                    "updated_at",
                ]
            )
        else:
            return Response(
                {"detail": "Invalid action. Use 'approve' or 'reject'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(OwnerApplicationAdminSerializer(application).data)


class CustomerDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get(self, request):
        user = request.user
        stations_visited = Station.objects.filter(
            charging_sessions__driver=user
        ).distinct().count()
        total_energy = ChargingSession.objects.filter(
            driver=user
        ).aggregate(total=Sum('energy_delivered_kwh'))['total'] or 0
        total_spent = ChargingSession.objects.filter(
            driver=user
        ).aggregate(total=Sum('total_cost'))['total'] or 0
        vehicle_count = Vehicle.objects.filter(owner=user).count()
        booking_count = Booking.objects.filter(driver=user).count()

        return Response({
            'stations_visited': stations_visited,
            'total_energy_kwh': str(total_energy),
            'total_spent': str(total_spent),
            'vehicle_count': vehicle_count,
            'booking_count': booking_count,
        })
