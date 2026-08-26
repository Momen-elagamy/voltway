from rest_framework.permissions import BasePermission


class IsStationOwner(BasePermission):
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.role != "station_owner":
            return False
        if not hasattr(request.user, "owner_application"):
            return True
        return request.user.owner_application.status == "approved"
