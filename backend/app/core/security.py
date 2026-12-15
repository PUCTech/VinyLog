from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import settings

_hasher = PasswordHasher()
_dummy_hash = _hasher.hash("unused")
ACCESS_TTL = timedelta(minutes=30)
ISSUER = "vinylog"
AUDIENCE = "vinylog-api"


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, stored_hash: str | None) -> bool:
    # Run Argon2 even when the account does not exist.
    try:
        return _hasher.verify(stored_hash or _dummy_hash, password) and bool(stored_hash)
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


def parse_access_token(token: str) -> int:
    claims = jwt.decode(
        token,
        settings.jwt_secret.get_secret_value(),
        algorithms=["HS256"],
        issuer=ISSUER,
        audience=AUDIENCE,
        options={"require": ["sub", "iat", "exp", "iss", "aud"]},
    )
    return int(claims["sub"])
