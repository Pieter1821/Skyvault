from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from config import get_settings
from database import AsyncSessionLocal
from exceptions import SkyVaultError
from handlers.errors import (
    http_exception_handler,
    skyvault_error_handler,
    unhandled_exception_handler,
    validation_exception_handler,
)
from opensky.client import OpenSkyClient
from routers import aircraft, flights, health, history, live, settings
from services.ingest_flights import ingest_airport_flights
from services.ingest_states import aggregate_flights_for_date, ingest_states, prune_old_snapshots
from services.settings_service import get_or_create_settings

scheduler = AsyncIOScheduler()
opensky_client = OpenSkyClient()


async def poll_states_job() -> None:
    async with AsyncSessionLocal() as session:
        try:
            await ingest_states(session, opensky_client)
        except Exception as exc:  # noqa: BLE001
            print(f"[poll_states_job] {exc}")


async def nightly_flights_job() -> None:
    async with AsyncSessionLocal() as session:
        try:
            await ingest_airport_flights(session, opensky_client)
        except Exception as exc:  # noqa: BLE001
            print(f"[nightly_flights_job] {exc}")


async def nightly_maintenance_job() -> None:
    async with AsyncSessionLocal() as session:
        yesterday = (datetime.now(UTC) - timedelta(days=1)).date()
        await aggregate_flights_for_date(session, yesterday)
        await prune_old_snapshots(session)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    async with AsyncSessionLocal() as session:
        await get_or_create_settings(session)
        from services.ingest_flights import seed_airports

        await seed_airports(session)

    scheduler.add_job(poll_states_job, "interval", seconds=settings.poll_interval_sec, id="poll_states")
    scheduler.add_job(nightly_flights_job, "cron", hour=3, minute=0, id="nightly_flights")
    scheduler.add_job(nightly_maintenance_job, "cron", hour=4, minute=0, id="nightly_maintenance")
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(title="SkyVault API", version="0.1.0", lifespan=lifespan)

app.add_exception_handler(SkyVaultError, skyvault_error_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

app_settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(live.router, prefix="/api")
app.include_router(aircraft.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(flights.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
