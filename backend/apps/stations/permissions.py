from rest_framework import permissions

from apps.accounts.permissions import IsAdmin, IsStationOwner


class StationPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_authenticated and (
            request.user.role in ("station_owner", "admin") or request.user.is_staff
        )

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return IsStationOwner().has_object_permission(request, view, obj) or IsAdmin().has_permission(request, view)
