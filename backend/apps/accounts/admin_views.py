from django.contrib.auth import get_user_model
from django.db.models import Count
from rest_framework import generics, filters

from apps.accounts.permissions import IsAdmin
from apps.accounts.serializers import AdminUserSerializer

User = get_user_model()


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    queryset = (
        User.objects.select_related('profile', 'owner_application')
        .annotate(station_count_annotated=Count('stations', distinct=True))
        .all()
    )
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['email', 'first_name', 'last_name']
    ordering_fields = ['date_joined', 'email', 'role']
    ordering = ['-date_joined']

    def get_queryset(self):
        qs = super().get_queryset()
        role_filter = self.request.query_params.get('role')
        if role_filter:
            qs = qs.filter(role=role_filter)
        return qs


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    queryset = User.objects.select_related('profile').all()
