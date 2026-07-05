from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user_id, require_user_id
from database import get_db
from opensky.rate_limit import get_credits_used_today, get_latest_credit_stats
from schemas.responses import LocationUpdate, SettingsResponse, StatsResponse
from services.ingest_states import get_aircraft_count
from services.settings_service import get_or_create_settings, update_location

router = APIRouter(tags=["settings"])


def _settings_response(row) -> SettingsResponse:
    return SettingsResponse(
        home_lat=row.home_lat,
        home_lon=row.home_lon,
        bbox_lamin=row.bbox_lamin,
        bbox_lomin=row.bbox_lomin,
        bbox_lamax=row.bbox_lamax,
        bbox_lomax=row.bbox_lomax,
        poll_interval_sec=row.poll_interval_sec,
    )


@router.get("/settings", response_model=SettingsResponse)
async def get_settings_route(
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> SettingsResponse:
    row = await get_or_create_settings(session, user_id=user_id)
    return _settings_response(row)


@router.patch("/settings/location", response_model=SettingsResponse)
async def patch_location(
    payload: LocationUpdate,
    session: AsyncSession = Depends(get_db),
    user_id=Depends(require_user_id),
) -> SettingsResponse:
    row = await update_location(session, payload.home_lat, payload.home_lon, user_id=user_id)
    return _settings_response(row)


@router.get("/stats", response_model=StatsResponse)
async def stats(
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> StatsResponse:
    remaining = await get_latest_credit_stats(session)
    used = {
        "states": await get_credits_used_today(session, "states"),
        "flights": await get_credits_used_today(session, "flights"),
        "tracks": await get_credits_used_today(session, "tracks"),
    }
    return StatsResponse(
        aircraft_tracked=await get_aircraft_count(session),
        credits_remaining=remaining,
        credits_used_today=used,
    )
