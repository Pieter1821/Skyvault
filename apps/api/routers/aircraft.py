from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user_id
from database import get_db
from exceptions import NotFoundError, to_http_exception
from opensky.client import OpenSkyClient
from schemas.responses import AircraftDetailsResponse
from services.aircraft_details import get_aircraft_details

router = APIRouter(prefix="/aircraft", tags=["aircraft"])
opensky_client = OpenSkyClient()


@router.get("/{icao24}/details", response_model=AircraftDetailsResponse)
async def aircraft_details(
    icao24: str,
    fetch_opensky: bool = Query(default=True),
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> AircraftDetailsResponse:
    cleaned = icao24.strip().lower()
    if len(cleaned) != 6 or not all(ch in "0123456789abcdef" for ch in cleaned):
        raise to_http_exception(
            NotFoundError("That plane ID does not look valid. It should be 6 letters or numbers.")
        )

    details = await get_aircraft_details(
        session,
        opensky_client,
        cleaned,
        fetch_opensky=fetch_opensky,
    )

    if details is None or (details.get("lat") is None and not details.get("opensky_live_state")):
        raise to_http_exception(
            NotFoundError("We do not have any saved data for this plane yet.")
        )
    return AircraftDetailsResponse(**details)
