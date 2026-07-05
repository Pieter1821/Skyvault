import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models.base import Base


class Flight(Base):
    __tablename__ = "flights"
    __table_args__ = (Index("ix_flights_flight_date_icao24", "flight_date", "icao24"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    icao24: Mapped[str] = mapped_column(String(6), ForeignKey("aircraft.icao24"), nullable=False)
    callsign: Mapped[str | None] = mapped_column(String(8), nullable=True)
    dep_icao: Mapped[str | None] = mapped_column(String(4), ForeignKey("airports.icao"), nullable=True)
    arr_icao: Mapped[str | None] = mapped_column(String(4), ForeignKey("airports.icao"), nullable=True)
    first_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    flight_date: Mapped[date] = mapped_column(Date, nullable=False)
    metadata_json: Mapped[dict | None] = mapped_column("metadata", JSONB, nullable=True)

    aircraft = relationship("Aircraft", back_populates="flights")
