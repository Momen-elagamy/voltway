from django.urls import path

from apps.accounts.admin_views import AdminUserListView, AdminUserDetailView
from apps.accounts.admin_audit import AdminAuditLogListView
from apps.accounts.views import (
    AdminOwnerApplicationActionView,
    AdminOwnerApplicationListView,
    AvatarUploadView,
    CustomerDashboardView,
    CurrentUserView,
    LoginView,
    LogoutView,
    OwnerApplicationStatusView,
    OwnerLoginView,
    OwnerOnboardingView,
    OwnerRegisterView,
    PasswordChangeView,
    PasswordForgotView,
    PasswordResetView,
    RegisterView,
    SendEmailVerificationView,
    TwoFactorActivateView,
    TwoFactorDisableView,
    TwoFactorSetupView,
    VerifyEmailView,
)
from rest_framework_simplejwt.views import TokenRefreshView

app_name = "accounts"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    # Security
    path("password/forgot/", PasswordForgotView.as_view(), name="password_forgot"),
    path("password/reset/", PasswordResetView.as_view(), name="password_reset"),
    path("password/change/", PasswordChangeView.as_view(), name="password_change"),
    path("email/send-verification/", SendEmailVerificationView.as_view(), name="email_send_verification"),
    path("email/verify/", VerifyEmailView.as_view(), name="email_verify"),
    path("2fa/setup/", TwoFactorSetupView.as_view(), name="2fa_setup"),
    path("2fa/activate/", TwoFactorActivateView.as_view(), name="2fa_activate"),
    path("2fa/disable/", TwoFactorDisableView.as_view(), name="2fa_disable"),
    path("me/", CurrentUserView.as_view(), name="current_user"),
    path("me/avatar/", AvatarUploadView.as_view(), name="avatar_upload"),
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
