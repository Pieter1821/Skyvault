from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models.base import Base


class Aircraft(Base):
    __tablename__ = "aircraft"

    icao24: Mapped[str] = mapped_column(String(6), primary_key=True)
    callsign_last: Mapped[str | None] = mapped_column(String(8), nullable=True)
    origin_country: Mapped[str | None] = mapped_column(String(64), nullable=True)
    category: Mapped[int | None] = mapped_column(Integer, nullable=True)
    manufacturer: Mapped[str | None] = mapped_column(String(64), nullable=True)
    model: Mapped[str | None] = mapped_column(String(64), nullable=True)
    type_code: Mapped[str | None] = mapped_column(String(8), nullable=True)
    aircraft_description: Mapped[str | None] = mapped_column(String(128), nullable=True)
    aircraft_family: Mapped[str | None] = mapped_column(String(32), nullable=True)

    snapshots = relationship("PositionSnapshot", back_populates="aircraft")
    flights = relationship("Flight", back_populates="aircraft")
