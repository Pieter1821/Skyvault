import uuid
from functools import lru_cache

import jwt
from fastapi import Header, HTTPException
from jwt import PyJWKClient

from config import get_settings
from exceptions import SkyVaultError

_ASYMMETRIC_ALGORITHMS = ("ES256", "RS256")


@lru_cache(maxsize=4)
def _jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url)


def _decode_with_jwks(token: str, supabase_url: str) -> dict:
    jwks_url = f"{supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg")
    if algorithm not in _ASYMMETRIC_ALGORITHMS:
        raise jwt.InvalidTokenError("Token is not signed with an asymmetric algorithm.")

    signing_key = _jwks_client(jwks_url).get_signing_key_from_jwt(token)
    return jwt.decode(
        token,
        signing_key.key,
        algorithms=[algorithm],
        audience="authenticated",
    )


def _decode_with_secret(token: str, secret: str) -> dict:
    return jwt.decode(
        token,
        secret,
        algorithms=["HS256"],
        audience="authenticated",
    )


def _decode_supabase_token(token: str) -> dict:
    settings = get_settings()
    if not settings.supabase_jwt_secret and not settings.supabase_url:
        raise SkyVaultError(
            code="auth_not_configured",
            message="Sign-in is not configured on the server yet.",
            status_code=503,
        )

    try:
        header = jwt.get_unverified_header(token)
    except jwt.DecodeError as exc:
        raise SkyVaultError(
            code="auth_invalid",
            message="Invalid sign-in token.",
            status_code=401,
        ) from exc

    algorithm = header.get("alg", "HS256")
    last_error: Exception | None = None

    if algorithm in _ASYMMETRIC_ALGORITHMS and settings.supabase_url:
        try:
            return _decode_with_jwks(token, settings.supabase_url)
        except jwt.ExpiredSignatureError as exc:
            raise SkyVaultError(
                code="auth_expired",
                message="Your session expired. Sign in again.",
                status_code=401,
            ) from exc
        except jwt.InvalidTokenError as exc:
            last_error = exc

    if settings.supabase_jwt_secret:
        try:
            return _decode_with_secret(token, settings.supabase_jwt_secret)
        except jwt.ExpiredSignatureError as exc:
            raise SkyVaultError(
                code="auth_expired",
                message="Your session expired. Sign in again.",
                status_code=401,
            ) from exc
        except jwt.InvalidTokenError as exc:
            last_error = exc

    raise SkyVaultError(
        code="auth_invalid",
        message="Invalid sign-in token.",
        status_code=401,
    ) from last_error


def user_id_from_token(token: str) -> uuid.UUID:
    payload = _decode_supabase_token(token)
    sub = payload.get("sub")
    if not sub:
        raise SkyVaultError(
            code="auth_invalid",
            message="Invalid sign-in token.",
            status_code=401,
        )
    try:
        return uuid.UUID(str(sub))
    except ValueError as exc:
        raise SkyVaultError(
            code="auth_invalid",
            message="Invalid user id in token.",
            status_code=401,
        ) from exc


async def get_optional_user_id(authorization: str | None = Header(default=None)) -> uuid.UUID | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None

    settings = get_settings()
    if not settings.supabase_jwt_secret and not settings.supabase_url:
        return None

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None

    try:
        return user_id_from_token(token)
    except SkyVaultError as exc:
        if exc.code in {"auth_invalid", "auth_expired"}:
            return None
        raise


def aal_from_token(token: str) -> str:
    payload = _decode_supabase_token(token)
    return str(payload.get("aal", "aal1"))


async def require_user_id(authorization: str | None = Header(default=None)) -> uuid.UUID:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=401,
            detail={
                "error": "auth_required",
                "message": "Sign in to save your settings.",
                "hint": "Create an account or sign in from the login page.",
            },
        )

    return user_id_from_token(authorization.split(" ", 1)[1].strip())
