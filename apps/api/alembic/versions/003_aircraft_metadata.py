"""Add manufacturer and model fields from OpenSky metadata."""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "003_aircraft_metadata"
down_revision: Union[str, None] = "002_snapshot_enrichment"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("aircraft", sa.Column("manufacturer", sa.String(length=64), nullable=True))
    op.add_column("aircraft", sa.Column("model", sa.String(length=64), nullable=True))
    op.add_column("aircraft", sa.Column("type_code", sa.String(length=8), nullable=True))
    op.add_column("aircraft", sa.Column("aircraft_description", sa.String(length=128), nullable=True))
    op.add_column("aircraft", sa.Column("aircraft_family", sa.String(length=32), nullable=True))


def downgrade() -> None:
    op.drop_column("aircraft", "aircraft_family")
    op.drop_column("aircraft", "aircraft_description")
    op.drop_column("aircraft", "type_code")
    op.drop_column("aircraft", "model")
    op.drop_column("aircraft", "manufacturer")
