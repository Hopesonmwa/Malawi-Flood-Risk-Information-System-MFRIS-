
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    ForeignKey,
    Identity,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class EnvironmentalLayer(Base):
    __tablename__ = "environmental_layers"

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    layer_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    factor_type: Mapped[str] = mapped_column(
        String(60),
        nullable=False,
    )

    source_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("data_sources.id"),
        nullable=True,
    )

    file_path: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    original_crs: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    resolution_description: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    measurement_unit: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    observation_start: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    observation_end: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    processing_status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    metadata_json: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JSONB,
        nullable=False,
        default=dict,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
    )
