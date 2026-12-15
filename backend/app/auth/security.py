import hmac
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import settings

_hasher = PasswordHasher()
_PEPPER_PREFIX = "pepper-v1:"
ACCESS_TTL = timedelta(minutes=30)
ISSUER = "vinylog"
AUDIENCE = "vinylog-api"


def _peppered_password(password: str) -> bytes:
    key = settings.password_pepper.get_secret_value().encode("utf-8")
    return hmac.digest(key, password.encode("utf-8"), "sha256")


def hash_password(password: str) -> str:
    return _PEPPER_PREFIX + _hasher.hash(_peppered_password(password))


_dummy_hash = hash_password("unused")


def needs_password_upgrade(stored_hash: str) -> bool:
    return stored_hash.startswith("$argon2id$")


def verify_password(password: str, stored_hash: str | None) -> bool:
    # Use the dummy hash to run Argon2 even for unknown accounts.
    encoded = stored_hash or _dummy_hash
    if encoded.startswith(_PEPPER_PREFIX):
        candidate = _peppered_password(password)
        encoded = encoded.removeprefix(_PEPPER_PREFIX)
    elif needs_password_upgrade(encoded):
        candidate = password.encode("utf-8")
    else:
        return False
    try:
        return _hasher.verify(encoded, candidate) and bool(stored_hash)
    except (InvalidHashError, VerificationError):
        return False


def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": str(user_id), "iat": now, "exp": now + ACCESS_TTL,
         "iss": ISSUER, "aud": AUDIENCE},
        settings.jwt_secret.get_secret_value(),
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict[str, str | int]:
    claims = jwt.decode(
        token,
        settings.jwt_secret.get_secret_value(),
        algorithms=["HS256"],
        issuer=ISSUER,
        audience=AUDIENCE,
        options={"require": ["sub", "iat", "exp", "iss", "aud"]},
    )
    subject = claims["sub"]
    if not isinstance(subject, str) or not subject.isascii() or not subject.isdecimal():
        raise jwt.InvalidTokenError("Invalid subject")
    if not 0 < int(subject) <= 2_147_483_647:
        raise jwt.InvalidTokenError("Invalid user id")
    return claims
