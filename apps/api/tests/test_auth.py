import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from auth import aal_from_token, user_id_from_token
from config import get_settings
from exceptions import SkyVaultError


@pytest.fixture(autouse=True)
def clear_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def jwt_secret(monkeypatch):
    secret = "test-jwt-secret-for-unit-tests"
    monkeypatch.setenv("SUPABASE_JWT_SECRET", secret)
    get_settings.cache_clear()
    return secret


def _make_token(secret: str, *, sub: str | None = None, aal: str = "aal1", expired: bool = False) -> str:
    user_id = sub or str(uuid.uuid4())
    payload = {
        "sub": user_id,
        "aud": "authenticated",
        "aal": aal,
        "exp": datetime.now(UTC) + (timedelta(seconds=-10) if expired else timedelta(hours=1)),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def test_user_id_from_token(jwt_secret):
    user_id = uuid.uuid4()
    token = _make_token(jwt_secret, sub=str(user_id))
    assert user_id_from_token(token) == user_id


def test_aal_from_token(jwt_secret):
    token = _make_token(jwt_secret, aal="aal2")
    assert aal_from_token(token) == "aal2"


def test_expired_token_raises(jwt_secret):
    token = _make_token(jwt_secret, expired=True)
    with pytest.raises(SkyVaultError) as exc:
        user_id_from_token(token)
    assert exc.value.code == "auth_expired"


def test_invalid_token_raises(jwt_secret):
    with pytest.raises(SkyVaultError) as exc:
        user_id_from_token("not-a-jwt")
    assert exc.value.code == "auth_invalid"


def test_missing_jwt_secret_raises(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "")
    monkeypatch.setenv("NEXT_PUBLIC_SUPABASE_URL", "")
    monkeypatch.setenv("SUPABASE_URL", "")
    get_settings.cache_clear()
    token = _make_token("some-secret")
    with pytest.raises(SkyVaultError) as exc:
        user_id_from_token(token)
    assert exc.value.code == "auth_not_configured"
