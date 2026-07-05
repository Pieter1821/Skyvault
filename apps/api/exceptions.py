from fastapi import HTTPException


class SkyVaultError(Exception):
    def __init__(self, message: str, *, code: str = "app_error", status_code: int = 500):
        self.message = message
        self.code = code
        self.status_code = status_code
        super().__init__(message)


class OpenSkyError(SkyVaultError):
    def __init__(self, message: str, *, status_code: int | None = None):
        super().__init__(
            message,
            code="opensky_error",
            status_code=status_code or 502,
        )


class NotFoundError(SkyVaultError):
    def __init__(self, message: str):
        super().__init__(message, code="not_found", status_code=404)


def to_http_exception(error: SkyVaultError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"error": error.code, "message": error.message},
    )
