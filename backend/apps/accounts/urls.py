from django.urls import path

from apps.accounts.admin_views import AdminUserListView, AdminUserDetailView
from apps.accounts.admin_audit import AdminAuditLogListView
from apps.accounts.views import (
    AdminOwnerApplicationActionView,
    AdminOwnerApplicationListView,
    CustomerDashboardView,
    CurrentUserView,
    LoginView,
    OwnerApplicationStatusView,
    OwnerLoginView,
    OwnerOnboardingView,
    OwnerRegisterView,
    RegisterView,
)
from rest_framework_simplejwt.views import TokenRefreshView

app_name = "accounts"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", CurrentUserView.as_view(), name="current_user"),
    # Owner auth
    path("owner/register/", OwnerRegisterView.as_view(), name="owner_register"),
    path("owner/login/", OwnerLoginView.as_view(), name="owner_login"),
    path("owner/onboarding/", OwnerOnboardingView.as_view(), name="owner_onboarding"),
    path("owner/status/", OwnerApplicationStatusView.as_view(), name="owner_status"),
    # Admin: owner applications
    path(
        "admin/owner-applications/",
        AdminOwnerApplicationListView.as_view(),
        name="admin_owner_applications",
    ),
    path(
        "admin/owner-applications/<int:pk>/action/",
        AdminOwnerApplicationActionView.as_view(),
        name="admin_owner_application_action",
    ),
    # Admin: users
    path("admin/users/", AdminUserListView.as_view(), name="admin_users"),
    path("admin/users/<int:pk>/", AdminUserDetailView.as_view(), name="admin_user_detail"),
    # Admin: audit logs
    path("admin/audit-logs/", AdminAuditLogListView.as_view(), name="admin_audit_logs"),
    # Customer dashboard
    path("customer/dashboard/", CustomerDashboardView.as_view(), name="customer_dashboard"),
]
