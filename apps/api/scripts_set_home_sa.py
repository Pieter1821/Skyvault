"""One-off: point the stored home location at Johannesburg, South Africa."""

import asyncio

from database import AsyncSessionLocal
from services.settings_service import update_location


async def main() -> None:
    async with AsyncSessionLocal() as session:
        row = await update_location(session, home_lat=-26.2041, home_lon=28.0473)
        print(f"home=({row.home_lat}, {row.home_lon})")
        print(f"bbox lat {row.bbox_lamin}..{row.bbox_lamax} lon {row.bbox_lomin}..{row.bbox_lomax}")


if __name__ == "__main__":
    asyncio.run(main())
