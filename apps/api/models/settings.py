import uuid

from sqlalchemy import Float, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from models.base import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True, unique=True, index=True)
    home_lat: Mapped[float] = mapped_column(Float, nullable=False)
    home_lon: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_lamin: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_lomin: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_lamax: Mapped[float] = mapped_column(Float, nullable=False)
    bbox_lomax: Mapped[float] = mapped_column(Float, nullable=False)
    poll_interval_sec: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
