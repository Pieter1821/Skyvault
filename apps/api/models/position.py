from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models.base import Base


class PositionSnapshot(Base):
    __tablename__ = "position_snapshots"
    __table_args__ = (
        Index("ix_position_snapshots_observed_at_icao24", "observed_at", "icao24"),
        Index("ix_position_snapshots_icao24_observed_at", "icao24", "observed_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    icao24: Mapped[str] = mapped_column(String(6), ForeignKey("aircraft.icao24"), nullable=False)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lon: Mapped[float | None] = mapped_column(Float, nullable=True)
    baro_altitude_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    velocity_m_s: Mapped[float | None] = mapped_column(Float, nullable=True)
    true_track_deg: Mapped[float | None] = mapped_column(Float, nullable=True)
    on_ground: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    squawk: Mapped[str | None] = mapped_column(String(4), nullable=True)
    geo_altitude_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    vertical_rate_m_s: Mapped[float | None] = mapped_column(Float, nullable=True)
    position_source: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    aircraft = relationship("Aircraft", back_populates="snapshots")
