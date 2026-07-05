"""Add geo altitude, vertical rate, and position source to snapshots."""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002_snapshot_enrichment"
down_revision: Union[str, None] = "001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("position_snapshots", sa.Column("geo_altitude_m", sa.Float(), nullable=True))
    op.add_column("position_snapshots", sa.Column("vertical_rate_m_s", sa.Float(), nullable=True))
    op.add_column("position_snapshots", sa.Column("position_source", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("position_snapshots", "position_source")
    op.drop_column("position_snapshots", "vertical_rate_m_s")
    op.drop_column("position_snapshots", "geo_altitude_m")
