from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.owner.permissions import IsStationOwner
from apps.staff.models import StationStaff
from apps.staff.serializers import StationStaffSerializer


class OwnerStaffViewSet(ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsStationOwner]
    serializer_class = StationStaffSerializer
    search_fields = ["user__email", "role"]
    ordering_fields = ["joined_at", "role"]
    ordering = ["-joined_at"]

    def get_queryset(self):
        return StationStaff.objects.filter(
            station__owner=self.request.user
        ).select_related("station", "user")

    def create(self, request, *args, **kwargs):
        from django.contrib.auth import get_user_model
        from apps.stations.models import Station

        User = get_user_model()

        email = (request.data.get("user_email") or "").strip().lower()
        user_id = request.data.get("user")
        if not email and not user_id:
            return Response(
                {"detail": "Staff member email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        staff_user = None
        if email:
            try:
                staff_user = User.objects.get(email__iexact=email)
            except User.DoesNotExist:
                return Response(
                    {"detail": "No VoltWay account found with this email. Ask them to register first."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            try:
                staff_user = User.objects.get(pk=user_id)
            except (User.DoesNotExist, TypeError, ValueError):
                return Response(
                    {"detail": "User not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

        if not staff_user.is_active:
            return Response(
                {"detail": "This account is inactive and cannot join as staff."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if staff_user.role == "admin":
            return Response(
                {"detail": "Admins cannot be added as station staff."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        station_id = request.data.get("station")
        try:
            station = Station.objects.get(id=station_id, owner=request.user)
        except (Station.DoesNotExist, TypeError, ValueError):
            return Response(
                {"detail": "Station not found or does not belong to you."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer_data = {
            "station": station.pk,
            "user": staff_user.pk,
            "role": request.data.get("role", "Operator"),
        }
        if "permissions" in request.data:
            serializer_data["permissions"] = request.data.get("permissions")
        serializer = self.get_serializer(data=serializer_data)
        serializer.is_valid(raise_exception=True)
        serializer.save(station=station)
        return Response(serializer.data, status=status.HTTP_201_CREATED)