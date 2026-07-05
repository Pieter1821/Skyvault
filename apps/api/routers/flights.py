from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user_id
from database import get_db
from schemas.responses import FlightTrackResponse
from services.calendar import get_flight_track

router = APIRouter(prefix="/flights", tags=["flights"])


@router.get("/{icao24}", response_model=FlightTrackResponse)
async def flight_track(
    icao24: str,
    date_param: date | None = Query(default=None, alias="date"),
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> FlightTrackResponse:
    points = await get_flight_track(session, icao24, date_param)
    return FlightTrackResponse(
        icao24=icao24.lower(),
        date=date_param.isoformat() if date_param else None,
        points=points,
    )
