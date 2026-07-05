from datetime import datetime, timezone

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from exceptions import OpenSkyError
from models.api_credit import ApiCreditLedger
from opensky.token_manager import TokenManager


class OpenSkyClient:
    def __init__(self, token_manager: TokenManager | None = None) -> None:
        self._settings = get_settings()
        self._token_manager = token_manager or TokenManager()

    async def _request(
        self,
        session: AsyncSession,
        method: str,
        path: str,
        *,
        bucket: str,
        params: dict | None = None,
    ) -> httpx.Response:
        settings = self._settings
        url = f"{settings.opensky_api_base.rstrip('/')}/{path.lstrip('/')}"
        headers: dict[str, str] = {}
        if settings.opensky_configured:
            headers = await self._token_manager.auth_headers()

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.request(method, url, params=params, headers=headers)
        except httpx.TimeoutException as exc:
            raise OpenSkyError("OpenSky took too long to respond. Try again in a moment.") from exc
        except httpx.RequestError as exc:
            raise OpenSkyError("Could not reach OpenSky. Check your internet connection.") from exc

        if response.status_code == 401 and settings.opensky_configured:
            await self._token_manager._refresh()  # noqa: SLF001
            headers = await self._token_manager.auth_headers()
            try:
                async with httpx.AsyncClient(timeout=60.0) as client:
                    response = await client.request(method, url, params=params, headers=headers)
            except httpx.TimeoutException as exc:
                raise OpenSkyError("OpenSky took too long to respond. Try again in a moment.") from exc
            except httpx.RequestError as exc:
                raise OpenSkyError("Could not reach OpenSky. Check your internet connection.") from exc

        if response.status_code == 404 and (path.startswith("flights/") or path.startswith("tracks/")):
            return response

        if response.status_code == 404 and path.startswith("metadata/"):
            return response

        if response.status_code == 429:
            raise OpenSkyError(
                "OpenSky rate limit reached. We need to wait before fetching more data.",
                status_code=429,
            )
        if response.status_code == 401:
            raise OpenSkyError(
                "OpenSky login failed. Check your API credentials in the server settings.",
                status_code=401,
            )
        if response.status_code >= 500:
            raise OpenSkyError(
                "OpenSky is having problems right now. Try again later.",
                status_code=502,
            )

        remaining_header = response.headers.get("X-Rate-Limit-Remaining")
        remaining = int(remaining_header) if remaining_header and remaining_header.isdigit() else None
        credits_used = 1
        if response.status_code not in (429, 404):
            session.add(
                ApiCreditLedger(
                    bucket=bucket,
                    credits_used=credits_used,
                    endpoint=path,
                    remaining=remaining,
                    at=datetime.now(timezone.utc),
                )
            )
            await session.commit()

        if response.status_code >= 400:
            raise OpenSkyError(
                f"OpenSky returned an error ({response.status_code}).",
                status_code=502,
            )

        return response

    async def get_track(
        self,
        session: AsyncSession,
        *,
        icao24: str,
        time: int = 0,
    ) -> dict | None:
        params = {"icao24": icao24.lower(), "time": time}
        response = await self._request(session, "GET", "tracks/all", bucket="tracks", params=params)
        if response.status_code == 404:
            return None
        return response.json()

    async def get_flights_for_aircraft(
        self,
        session: AsyncSession,
        *,
        icao24: str,
        begin: int,
        end: int,
    ) -> list[dict]:
        params = {"icao24": icao24.lower(), "begin": begin, "end": end}
        response = await self._request(
            session,
            "GET",
            "flights/aircraft",
            bucket="flights",
            params=params,
        )
        if response.status_code == 404:
            return []
        return response.json()

    async def get_states_for_aircraft(
        self,
        session: AsyncSession,
        *,
        icao24: str,
    ) -> dict | None:
        params = {"icao24": icao24.lower(), "extended": 1}
        response = await self._request(session, "GET", "states/all", bucket="states", params=params)
        payload = response.json()
        states = payload.get("states") or []
        if not states:
            return None
        return {"time": payload.get("time"), "state": states[0]}

    async def get_aircraft_metadata(
        self,
        session: AsyncSession,
        *,
        icao24: str,
    ) -> dict | None:
        path = f"metadata/aircraft/icao/{icao24.lower()}"
        response = await self._request(session, "GET", path, bucket="metadata", params=None)
        if response.status_code == 404:
            return None
        return response.json()

    async def get_states_all(
        self,
        session: AsyncSession,
        *,
        lamin: float,
        lomin: float,
        lamax: float,
        lomax: float,
    ) -> dict:
        params = {
            "lamin": lamin,
            "lomin": lomin,
            "lamax": lamax,
            "lomax": lomax,
            "extended": 1,
        }
        response = await self._request(session, "GET", "states/all", bucket="states", params=params)
        return response.json()

    async def get_flights_arrival(
        self,
        session: AsyncSession,
        *,
        airport: str,
        begin: int,
        end: int,
    ) -> list[dict]:
        params = {"airport": airport, "begin": begin, "end": end}
        response = await self._request(session, "GET", "flights/arrival", bucket="flights", params=params)
        if response.status_code == 404:
            return []
        return response.json()

    async def get_flights_departure(
        self,
        session: AsyncSession,
        *,
        airport: str,
        begin: int,
        end: int,
    ) -> list[dict]:
        params = {"airport": airport, "begin": begin, "end": end}
        response = await self._request(session, "GET", "flights/departure", bucket="flights", params=params)
        if response.status_code == 404:
            return []
        return response.json()
