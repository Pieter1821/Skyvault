from datetime import datetime, timedelta

import httpx

from config import get_settings


class TokenManager:
    """OAuth2 client credentials token manager for OpenSky."""

    def __init__(self) -> None:
        self._settings = get_settings()
        self._token: str | None = None
        self._expires_at: datetime | None = None
        self._refresh_margin = timedelta(seconds=30)

    async def get_token(self) -> str:
        if self._token and self._expires_at and datetime.now() < self._expires_at:
            return self._token
        return await self._refresh()

    async def _refresh(self) -> str:
        settings = self._settings
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                settings.opensky_token_url,
                data={
                    "grant_type": "client_credentials",
                    "client_id": settings.opensky_client_id,
                    "client_secret": settings.opensky_client_secret,
                },
            )
            response.raise_for_status()
            data = response.json()

        self._token = data["access_token"]
        expires_in = int(data.get("expires_in", 1800))
        self._expires_at = datetime.now() + timedelta(seconds=expires_in) - self._refresh_margin
        return self._token

    async def auth_headers(self) -> dict[str, str]:
        token = await self.get_token()
        return {"Authorization": f"Bearer {token}"}
