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


class IsOwnerOfStation(BasePermission):
    def has_object_permission(self, request, view, obj):
        station = self._get_station(obj)
        if station is None:
            return False
        return station.owner == request.user

    @staticmethod
    def _get_station(obj):
        if hasattr(obj, "station"):
            return obj.station
        if hasattr(obj, "owner"):
            return obj
        return None
