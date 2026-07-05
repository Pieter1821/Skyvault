import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from models.settings import UserSettings


def compute_bbox(home_lat: float, home_lon: float, delta_lat: float = 1.5, delta_lon: float = 2.0) -> dict[str, float]:
    return {
        "bbox_lamin": home_lat - delta_lat,
        "bbox_lamax": home_lat + delta_lat,
        "bbox_lomin": home_lon - delta_lon,
        "bbox_lomax": home_lon + delta_lon,
    }


async def _create_settings(
    session: AsyncSession,
    *,
    home_lat: float,
    home_lon: float,
    poll_interval_sec: int,
    user_id: uuid.UUID | None = None,
) -> UserSettings:
    bbox = compute_bbox(home_lat, home_lon)
    row = UserSettings(
        user_id=user_id,
        home_lat=home_lat,
        home_lon=home_lon,
        poll_interval_sec=poll_interval_sec,
        **bbox,
    )
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return row


async def get_or_create_settings(session: AsyncSession, user_id: uuid.UUID | None = None) -> UserSettings:
    settings = get_settings()

    if user_id is not None:
        result = await session.execute(select(UserSettings).where(UserSettings.user_id == user_id))
        row = result.scalar_one_or_none()
        if row:
            return row
        return await _create_settings(
            session,
            home_lat=settings.default_home_lat,
            home_lon=settings.default_home_lon,
            poll_interval_sec=settings.poll_interval_sec,
            user_id=user_id,
        )

    result = await session.execute(select(UserSettings).where(UserSettings.user_id.is_(None)).limit(1))
    row = result.scalar_one_or_none()
    if row:
        return row

    return await _create_settings(
        session,
        home_lat=settings.default_home_lat,
        home_lon=settings.default_home_lon,
        poll_interval_sec=settings.poll_interval_sec,
        user_id=None,
    )


async def update_location(
    session: AsyncSession,
    home_lat: float,
    home_lon: float,
    user_id: uuid.UUID | None = None,
) -> UserSettings:
    row = await get_or_create_settings(session, user_id=user_id)
    bbox = compute_bbox(home_lat, home_lon)
    row.home_lat = home_lat
    row.home_lon = home_lon
    row.bbox_lamin = bbox["bbox_lamin"]
    row.bbox_lamax = bbox["bbox_lamax"]
    row.bbox_lomin = bbox["bbox_lomin"]
    row.bbox_lomax = bbox["bbox_lomax"]
    await session.commit()
    await session.refresh(row)
    return row
