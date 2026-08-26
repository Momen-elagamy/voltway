from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.encoding import force_str
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts import tokens as token_utils
from apps.accounts.models import AuditLog, OwnerApplication, UserProfile
from apps.accounts.permissions import IsAdmin, IsCustomer, IsStationOwnerRole
from apps.accounts.serializers import (
    OwnerApplicationAdminSerializer,
    OwnerApplicationSerializer,
    OwnerRegisterSerializer,
    PasswordChangeSerializer,
    PasswordForgotSerializer,
    PasswordResetSerializer,
    RegisterSerializer,
    TwoFactorActivateSerializer,
    TwoFactorDisableSerializer,
    UserSerializer,
)
from apps.accounts.totp import generate_totp_secret, otpauth_uri, verify_totp
from apps.bookings.models import Booking
from apps.charging.models import ChargingSession
from apps.vehicles.models import Vehicle

User = get_user_model()

FRONTEND_BASE_URL = getattr(settings, "FRONTEND_BASE_URL", "http://localhost:5173")


def _pwd_claim(user):
    """Short fingerprint of the current password hash.

    Embedded in issued tokens; VoltWayJWTAuthentication rejects any token
    whose claim no longer matches (e.g. after a password reset), so stolen
    access tokens die on password change instead of living out their TTL.
    """
    import hashlib

    return hashlib.sha256(user.password.encode()).hexdigest()[:16]


def issue_tokens(user):
    """Issue a refresh+access pair carrying the pwd fingerprint."""
    from apps.accounts.authentication import issue_token_pair

    return issue_token_pair(user)


class TwoFactorTokenObtainMixin:
    """Adds optional TOTP verification + password fingerprint to logins."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["pwd"] = _pwd_claim(user)
        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        def _fail_2fa(message):
            raise serializers.ValidationError({"otp": message})

        if self.user.totp_enabled:
            otp = str(attrs.get("otp") or "").strip()
            if not otp:
                _fail_2fa("two_factor_required")
            if not verify_totp(self.user.totp_secret, otp):
                _fail_2fa("Invalid authentication code.")
        return data


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": issue_tokens(user),
            },
            status=status.HTTP_201_CREATED,
        )


class TwoFactorLoginSerializer(TwoFactorTokenObtainMixin, TokenObtainPairSerializer):
    """Main login: accepts an optional `otp` field for 2FA-enabled accounts."""

    otp = serializers.CharField(required=False, allow_blank=True)


class LoginView(TokenObtainPairView):
    serializer_class = TwoFactorLoginSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AvatarUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    MAX_AVATAR_BYTES = 2 * 1024 * 1024  # 2 MB
    ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}

    def post(self, request):
        image = request.FILES.get("avatar")
        if not image:
            return Response(
                {"detail": "An 'avatar' file is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if image.size > self.MAX_AVATAR_BYTES:
            return Response(
                {"detail": "Avatar must be smaller than 2 MB."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if image.content_type not in self.ALLOWED_CONTENT_TYPES:
            return Response(
                {"detail": "Avatar must be a JPEG, PNG or WebP image."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verify the payload really decodes as an image (blocks disguised uploads).
        try:
            from io import BytesIO

            from PIL import Image

            Image.open(BytesIO(image.read())).verify()
        except Exception:
            return Response(
                {"detail": "Uploaded file is not a valid image."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        finally:
            image.seek(0)

        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        profile.avatar = image
        profile.save(update_fields=["avatar", "updated_at"])
        return Response(
            UserSerializer(request.user, context={"request": request}).data
        )


# ---- Security: logout, passwords, email verification, 2FA ----


def _blacklist_user_tokens(user, exclude_refresh=None):
    """Revoke every outstanding refresh token for the user."""
    from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

    for outstanding in OutstandingToken.objects.filter(user=user):
        if exclude_refresh and outstanding.jti == exclude_refresh["jti"]:
            continue
        try:
            RefreshToken(outstanding.token).blacklist()
        except TokenError:
            continue


def _send_email(subject, message, recipient):
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@voltway.local"),
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True
    except Exception:
        import logging

        logging.getLogger("voltway.accounts").warning(
            "email.send_failed recipient=%s subject=%s", recipient, subject, exc_info=True
        )
        return False


class LogoutView(APIView):
    """Blacklist the supplied refresh token (server-side revocation)."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            return Response(
                {"detail": "A 'refresh' token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh)
        except TokenError:
            return Response(
                {"detail": "Invalid or expired token."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        token.blacklist()
        AuditLog.objects.create(
            actor=request.user,
            action="auth.logout",
            target_type="user",
            target_id=str(request.user.pk),
        )
        return Response({"detail": "Logged out."}, status=status.HTTP_200_OK)


class PasswordForgotView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordForgotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data["email"]).first()
        # Always answer 200 with the same shape: no account enumeration.
        if user and user.is_active:
            reset_token = token_utils.make_password_reset_token(user)
            link = "{0}/reset-password?uid={1}&token={2}".format(
                FRONTEND_BASE_URL, user.pk, reset_token
            )
            _send_email(
                subject="VoltWay password reset",
                message=(
                    "You requested a password reset for your VoltWay account.\n\n"
                    "Open the link below within one hour to choose a new password:\n\n"
                    "{0}\n\n"
                    "If you did not request this, you can safely ignore this email."
                ).format(link),
                recipient=user.email,
            )
        return Response({"detail": "If that email exists, a reset link has been sent."})


class PasswordResetView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.filter(pk=data["uid"]).first()
        if not user or not token_utils.check_password_reset_token(user, data["token"]):
            return Response(
                {"detail": "This reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(data["password"])
        user.save(update_fields=["password"])
        _blacklist_user_tokens(user)  # kill every existing session
        AuditLog.objects.create(
            actor=user,
            action="auth.password_reset",
            target_type="user",
            target_id=str(user.pk),
        )
        return Response({"detail": "Password updated. You can now sign in."})


class PasswordChangeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        _blacklist_user_tokens(user)
        tokens = issue_tokens(user)
        AuditLog.objects.create(
            actor=user,
            action="auth.password_change",
            target_type="user",
            target_id=str(user.pk),
        )
        return Response({"detail": "Password changed.", "tokens": tokens})


class SendEmailVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        if request.user.email_verified:
            return Response({"detail": "Email is already verified."})
        verification_token = token_utils.make_email_verification_token(request.user)
        link = "{0}/verify-email?token={1}".format(FRONTEND_BASE_URL, verification_token)
        sent = _send_email(
            subject="Verify your VoltWay email",
            message=(
                "Welcome to VoltWay!\n\n"
                "Confirm your email address using the link below (valid 48 hours):\n\n"
                "{0}"
            ).format(link),
            recipient=request.user.email,
        )
        if not sent:
            # Dev convenience: surface the link when no mail backend exists.
            return Response({"detail": "Verification email queued.", "verify_url": link})
        return Response({"detail": "Verification email sent."})


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def get(self, request):
        raw_token = request.query_params.get("token")
        if not raw_token:
            return Response({"detail": "A 'token' query parameter is required."}, status=400)
        uid_str, _, _ = force_str(raw_token).partition(":")
        # The signed payload embeds "pk:email"; extract pk without trusting it.
        try:
            uid = int(uid_str.split(":")[0])
        except ValueError:
            return Response({"detail": "Invalid verification link."}, status=400)
        user = User.objects.filter(pk=uid).first()
        if not user or not token_utils.check_email_verification_token(user, raw_token):
            return Response(
                {"detail": "This verification link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not user.email_verified:
            user.email_verified = True
            user.save(update_fields=["email_verified"])
        return Response({"detail": "Email verified.", "email": user.email})


class TwoFactorSetupView(APIView):
    """Generate (or regenerate) a pending TOTP secret. Not active until verified."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.totp_enabled:
            return Response(
                {"detail": "Two-factor authentication is already enabled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        secret = generate_totp_secret()
        request.user.totp_secret = secret
        request.user.save(update_fields=["totp_secret", "updated_at"])
        return Response(
            {
                "secret": secret,
                "otpauth_uri": otpauth_uri(secret, request.user.email),
            }
        )


class TwoFactorActivateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = TwoFactorActivateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.totp_secret:
            return Response(
                {"detail": "Call setup first to generate a secret."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if request.user.totp_enabled:
            return Response(
                {"detail": "Two-factor authentication is already enabled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not verify_totp(request.user.totp_secret, serializer.validated_data["code"]):
            return Response({"detail": "Invalid authentication code."}, status=400)
        request.user.totp_enabled = True
        request.user.save(update_fields=["totp_enabled", "updated_at"])
        AuditLog.objects.create(
            actor=request.user,
            action="auth.2fa_enabled",
            target_type="user",
            target_id=str(request.user.pk),
        )
        return Response({"detail": "Two-factor authentication enabled."})


class TwoFactorDisableView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = TwoFactorDisableSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.totp_enabled:
            return Response(
                {"detail": "Two-factor authentication is not enabled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not request.user.check_password(serializer.validated_data["password"]):
            return Response({"detail": "Password is incorrect."}, status=400)
        if not verify_totp(request.user.totp_secret, serializer.validated_data["code"]):
            return Response({"detail": "Invalid authentication code."}, status=400)
        request.user.totp_enabled = False
        request.user.totp_secret = ""
        request.user.save(update_fields=["totp_enabled", "totp_secret", "updated_at"])
        AuditLog.objects.create(
            actor=request.user,
            action="auth.2fa_disabled",
            target_type="user",
            target_id=str(request.user.pk),
        )
        return Response({"detail": "Two-factor authentication disabled."})


# ---- Owner auth views ----


class OwnerTokenObtainPairSerializer(
    TwoFactorTokenObtainMixin, TokenObtainPairSerializer
):
    otp = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        data = super().validate(attrs)
        if self.user.role != "station_owner":
            # Plain message -> surfaces as {"non_field_errors": ["..."]} with a
            # 400 status, which the frontend maps to a friendly banner.
            raise serializers.ValidationError(
                "This account is not a station owner. Use the main sign-in page."
            )
        return data


class OwnerRegisterView(generics.CreateAPIView):
    serializer_class = OwnerRegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": issue_tokens(user),
            },
            status=status.HTTP_201_CREATED,
        )


class OwnerLoginView(TokenObtainPairView):
    serializer_class = OwnerTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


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
        from django.db.models import Count, Sum

        session_stats = ChargingSession.objects.filter(driver=request.user).aggregate(
            stations_visited=Count("station", distinct=True),
            total_energy=Sum("energy_delivered_kwh"),
            total_spent=Sum("total_cost"),
        )

        return Response({
            'stations_visited': session_stats["stations_visited"],
            'total_energy_kwh': str(session_stats["total_energy"] or 0),
            'total_spent': str(session_stats["total_spent"] or 0),
            'vehicle_count': Vehicle.objects.filter(owner=request.user).count(),
            'booking_count': Booking.objects.filter(driver=request.user).count(),
        })
