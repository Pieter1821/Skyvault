from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from exceptions import SkyVaultError


def _error_body(*, error: str, message: str, hint: str | None = None) -> dict:
    body: dict = {"error": error, "message": message}
    if hint:
        body["hint"] = hint
    return body


async def skyvault_error_handler(_request: Request, exc: SkyVaultError) -> JSONResponse:
    hint = None
    if exc.code == "opensky_error" and exc.status_code == 429:
        hint = "OpenSky limits how often we can fetch data. Plane list data from your area may still work."
    return JSONResponse(
        status_code=exc.status_code,
        content=_error_body(error=exc.code, message=exc.message, hint=hint),
    )


async def http_exception_handler(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
    detail = exc.detail
    if isinstance(detail, dict):
        return JSONResponse(status_code=exc.status_code, content=detail)
    return JSONResponse(
        status_code=exc.status_code,
        content=_error_body(error="http_error", message=str(detail)),
    )


async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    messages = []
    for item in exc.errors():
        loc = " → ".join(str(part) for part in item.get("loc", []) if part != "body")
        msg = item.get("msg", "Invalid value")
        messages.append(f"{loc}: {msg}" if loc else msg)
    return JSONResponse(
        status_code=422,
        content=_error_body(
            error="validation_error",
            message="Some of the information you sent was not valid.",
            hint="; ".join(messages[:3]),
        ),
    )


async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content=_error_body(
            error="server_error",
            message="Something went wrong on the server.",
            hint="Check the API terminal for details, then try again.",
        ),
    )
