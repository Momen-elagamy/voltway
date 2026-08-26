"""Signed single-purpose tokens for password reset and email verification.

Uses django.core.signing so no extra DB table is required. Tokens embed the
user's current password hash in the salt, so any password change immediately
invalidates outstanding reset links. Timestamped -> expire automatically.
"""

from django.core import signing

PASSWORD_RESET_SALT = "voltway.password.reset"
EMAIL_VERIFY_SALT = "voltway.email.verify"

PASSWORD_RESET_TIMEOUT = 60 * 60  # 1 hour
EMAIL_VERIFY_TIMEOUT = 60 * 60 * 48  # 48 hours


def make_password_reset_token(user):
    signer = signing.TimestampSigner(salt="{0}.{1}".format(PASSWORD_RESET_SALT, user.password))
    return signer.sign(str(user.pk))


def check_password_reset_token(user, token):
    try:
        signer = signing.TimestampSigner(salt="{0}.{1}".format(PASSWORD_RESET_SALT, user.password))
        value = signer.unsign(token, max_age=PASSWORD_RESET_TIMEOUT)
    except (signing.BadSignature, signing.SignatureExpired):
        return False
    return value == str(user.pk)


def make_email_verification_token(user):
    signer = signing.TimestampSigner(
        salt="{0}.{1}".format(EMAIL_VERIFY_SALT, int(user.email_verified))
    )
    return signer.sign("{0}:{1}".format(user.pk, user.email))


def check_email_verification_token(user, token):
    try:
        signer = signing.TimestampSigner(
            salt="{0}.{1}".format(EMAIL_VERIFY_SALT, int(user.email_verified))
        )
        value = signer.unsign(token, max_age=EMAIL_VERIFY_TIMEOUT)
    except (signing.BadSignature, signing.SignatureExpired):
        return False
    return value == "{0}:{1}".format(user.pk, user.email)
