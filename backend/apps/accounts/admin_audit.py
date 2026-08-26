from rest_framework import permissions, serializers
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.accounts.models import AuditLog
from apps.accounts.permissions import IsAdmin

# Backwards-compatible re-export (admin.py and seed commands import from here).
__all__ = ["AuditLog", "AuditLogSerializer", "AdminAuditLogListView"]

MAX_AUDIT_LOG_PAGE_SIZE = 500
DEFAULT_AUDIT_LOG_PAGE_SIZE = 100


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = AuditLog
        fields = ['id', 'actor', 'actor_email', 'action', 'target_type', 'target_id', 'details', 'ip_address', 'created_at']
        read_only_fields = ['id', 'created_at']


class AdminAuditLogListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = AuditLog.objects.select_related('actor').all()

        action_filter = request.query_params.get('action')
        if action_filter:
            qs = qs.filter(action=action_filter)

        target_type = request.query_params.get('target_type')
        if target_type:
            qs = qs.filter(target_type=target_type)

        try:
            limit = int(request.query_params.get('limit', DEFAULT_AUDIT_LOG_PAGE_SIZE))
        except (TypeError, ValueError):
            limit = DEFAULT_AUDIT_LOG_PAGE_SIZE
        limit = max(1, min(limit, MAX_AUDIT_LOG_PAGE_SIZE))

        logs = qs[:limit]
        serializer = AuditLogSerializer(logs, many=True)
        return Response(serializer.data)
