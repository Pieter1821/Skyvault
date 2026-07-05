from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user_id
from database import get_db
from schemas.responses import HistoryResponse
from services.calendar import get_history_for_date

router = APIRouter(prefix="/history", tags=["history"])


@router.get("", response_model=HistoryResponse)
async def history(
    date_param: date = Query(..., alias="date"),
    session: AsyncSession = Depends(get_db),
    user_id=Depends(get_optional_user_id),
) -> HistoryResponse:
    flights = await get_history_for_date(session, date_param)
    return HistoryResponse(date=date_param.isoformat(), count=len(flights), flights=flights)
