"""Initial SkyVault schema."""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "airports",
        sa.Column("icao", sa.String(length=4), nullable=False),
        sa.Column("name", sa.String(length=128), nullable=True),
        sa.Column("lat", sa.Float(), nullable=True),
        sa.Column("lon", sa.Float(), nullable=True),
        sa.PrimaryKeyConstraint("icao"),
    )
    op.create_table(
        "aircraft",
        sa.Column("icao24", sa.String(length=6), nullable=False),
        sa.Column("callsign_last", sa.String(length=8), nullable=True),
        sa.Column("origin_country", sa.String(length=64), nullable=True),
        sa.Column("category", sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint("icao24"),
    )
    op.create_table(
        "user_settings",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("home_lat", sa.Float(), nullable=False),
        sa.Column("home_lon", sa.Float(), nullable=False),
        sa.Column("bbox_lamin", sa.Float(), nullable=False),
        sa.Column("bbox_lomin", sa.Float(), nullable=False),
        sa.Column("bbox_lamax", sa.Float(), nullable=False),
        sa.Column("bbox_lomax", sa.Float(), nullable=False),
        sa.Column("poll_interval_sec", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "ingestion_jobs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("job_type", sa.String(length=64), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("message", sa.String(length=512), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "api_credit_ledger",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("bucket", sa.String(length=32), nullable=False),
        sa.Column("credits_used", sa.Integer(), nullable=False),
        sa.Column("endpoint", sa.String(length=128), nullable=False),
        sa.Column("remaining", sa.Integer(), nullable=True),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "flights",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("icao24", sa.String(length=6), nullable=False),
        sa.Column("callsign", sa.String(length=8), nullable=True),
        sa.Column("dep_icao", sa.String(length=4), nullable=True),
        sa.Column("arr_icao", sa.String(length=4), nullable=True),
        sa.Column("first_seen", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_seen", sa.DateTime(timezone=True), nullable=False),
        sa.Column("flight_date", sa.Date(), nullable=False),
        sa.Column("metadata", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(["arr_icao"], ["airports.icao"]),
        sa.ForeignKeyConstraint(["dep_icao"], ["airports.icao"]),
        sa.ForeignKeyConstraint(["icao24"], ["aircraft.icao24"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_flights_flight_date_icao24", "flights", ["flight_date", "icao24"], unique=False)
    op.create_table(
        "position_snapshots",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("icao24", sa.String(length=6), nullable=False),
        sa.Column("observed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("lat", sa.Float(), nullable=True),
        sa.Column("lon", sa.Float(), nullable=True),
        sa.Column("baro_altitude_m", sa.Float(), nullable=True),
        sa.Column("velocity_m_s", sa.Float(), nullable=True),
        sa.Column("true_track_deg", sa.Float(), nullable=True),
        sa.Column("on_ground", sa.Boolean(), nullable=False),
        sa.Column("squawk", sa.String(length=4), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["icao24"], ["aircraft.icao24"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_position_snapshots_observed_at_icao24", "position_snapshots", ["observed_at", "icao24"], unique=False)
    op.create_index("ix_position_snapshots_icao24_observed_at", "position_snapshots", ["icao24", "observed_at"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_position_snapshots_icao24_observed_at", table_name="position_snapshots")
    op.drop_index("ix_position_snapshots_observed_at_icao24", table_name="position_snapshots")
    op.drop_table("position_snapshots")
    op.drop_index("ix_flights_flight_date_icao24", table_name="flights")
    op.drop_table("flights")
    op.drop_table("api_credit_ledger")
    op.drop_table("ingestion_jobs")
    op.drop_table("user_settings")
    op.drop_table("aircraft")
    op.drop_table("airports")
