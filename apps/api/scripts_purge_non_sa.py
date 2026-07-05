"""One-off: remove snapshots/flights captured before the move to South Africa."""

import asyncio

from sqlalchemy import delete, func, select

from database import AsyncSessionLocal
from models.aircraft import Aircraft
from models.flight import Flight
from models.position import PositionSnapshot


async def main() -> None:
    async with AsyncSessionLocal() as session:
        before = await session.scalar(select(func.count()).select_from(PositionSnapshot))
        await session.execute(delete(PositionSnapshot))
        await session.execute(delete(Flight))
        await session.execute(delete(Aircraft))
        await session.commit()
        print(f"purged {before} snapshots + flights + aircraft; vault now SA-only")


if __name__ == "__main__":
    asyncio.run(main())
