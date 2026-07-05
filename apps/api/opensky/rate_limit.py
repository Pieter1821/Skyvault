from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.api_credit import ApiCreditLedger


async def get_latest_credit_stats(session: AsyncSession) -> dict[str, int | None]:
    buckets = ("states", "flights", "tracks")
    stats: dict[str, int | None] = {}
    for bucket in buckets:
        result = await session.execute(
            select(ApiCreditLedger.remaining)
            .where(ApiCreditLedger.bucket == bucket)
            .order_by(ApiCreditLedger.at.desc())
            .limit(1)
        )
        stats[bucket] = result.scalar_one_or_none()
    return stats


async def get_credits_used_today(session: AsyncSession, bucket: str) -> int:
    start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    result = await session.execute(
        select(ApiCreditLedger.credits_used).where(
            ApiCreditLedger.bucket == bucket,
            ApiCreditLedger.at >= start,
        )
    )
    rows = result.scalars().all()
    return sum(rows)
