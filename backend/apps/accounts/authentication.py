"""JWT authentication that invalidates access tokens after password changes.

SimpleJWT access tokens are stateless, so a stolen access token stays valid
until its TTL even after the account password changes. We mitigate this by
embedding a fingerprint of the current password hash ("pwd" claim) in every
token we issue and verifying it on each request. The user row is already
fetched by SimpleJWT during authentication, so the extra comparison is free.
"""

import hashlib

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken


def pwd_claim_for(user):
    return hashlib.sha256(user.password.encode()).hexdigest()[:16]


def issue_token_pair(user):
    """Refresh+access pair carrying the pwd fingerprint (for non-login flows)."""
    refresh = VoltWayRefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


class VoltWayRefreshToken(RefreshToken):
    """RefreshToken whose issued tokens carry the pwd fingerprint."""

    @classmethod
    def for_user(cls, user):
        token = super().for_user(user)
        token["pwd"] = pwd_claim_for(user)
        return token


class VoltWayJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user = super().get_user(validated_token)

        expected = pwd_claim_for(user)
        claimed = validated_token.get("pwd")

        if claimed is None:
            # Tokens issued before the claim existed are rejected to keep
            # the guarantee uniform. Clients simply sign in again.
            raise InvalidToken("Session expired. Please sign in again.")

        if claimed != expected:
            raise InvalidToken(
                "Your password changed recently. Please sign in again."
            )

        return user
