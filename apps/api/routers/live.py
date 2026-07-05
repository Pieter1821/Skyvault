from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user_id
from database import get_db
from exceptions import SkyVaultError
from schemas.responses import LiveAircraftResponse
from services.calendar import get_live_aircraft

router = APIRouter(prefix="/live", tags=["live"])


@router.get("/aircraft", response_model=LiveAircraftResponse)
async def live_aircraft(
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> LiveAircraftResponse:
    try:
        aircraft = await get_live_aircraft(session)
    except SQLAlchemyError as exc:
        raise SkyVaultError(
            "Could not read plane data from the database.",
            code="database_error",
            status_code=503,
        ) from exc

    return LiveAircraftResponse(
        count=len(aircraft),
        aircraft=aircraft,
        updated_at=datetime.now(UTC),
    )
