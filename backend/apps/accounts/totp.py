"""Self-contained TOTP (RFC 6238) helpers -- no external dependencies.

Used for two-factor authentication. Secrets are base32 (no padding),
codes are 6 digits with a 30 second step and +/-1 step skew tolerance.
"""

import base64
import hashlib
import hmac
import secrets
import struct
import time

TOTP_STEP = 30
TOTP_DIGITS = 6


def generate_totp_secret(length=20):
    raw = secrets.token_bytes(length)
    return base64.b32encode(raw).decode("ascii").rstrip("=")


def _decode_secret(secret):
    padding = "=" * ((8 - len(secret) % 8) % 8)
    return base64.b32decode(secret + padding)


def totp_at(secret, timestamp=None):
    """Compute the TOTP code valid at the given unix timestamp."""
    counter = int((timestamp if timestamp is not None else time.time()) // TOTP_STEP)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(_decode_secret(secret), msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code = (
        struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF
    ) % (10**TOTP_DIGITS)
    return str(code).zfill(TOTP_DIGITS)


def verify_totp(secret, code, window=1):
    """Constant-time verification allowing +/- `window` steps of clock skew."""
    if not secret or not code:
        return False
    code = str(code).strip().replace(" ", "")
    if not code.isdigit() or len(code) != TOTP_DIGITS:
        return False
    now = time.time()
    ok = False
    for i in range(-window, window + 1):
        expected = totp_at(secret, now + i * TOTP_STEP)
        if hmac.compare_digest(expected, code):
            ok = True
    return ok


def otpauth_uri(secret, email, issuer="VoltWay"):
    label = "{0}:{1}".format(issuer, email)
    return "otpauth://totp/{0}?secret={1}&issuer={2}".format(label, secret, issuer)
