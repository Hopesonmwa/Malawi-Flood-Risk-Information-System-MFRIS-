from datetime import datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Integer,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from geoalchemy2 import Geometry

from app.models.base import Base


class ExposureAsset(Base):
    __tablename__ = "exposure_assets"

    __table_args__ = (
        CheckConstraint(
            "asset_status IN ('active', 'inactive', 'unverified')",
            name="exposure_asset_status_check",
        ),
        CheckConstraint(
            "asset_type IN ('building', 'road', 'health_facility', "
            "'school', 'market', 'port', 'population_area', 'other')",
            name="exposure_asset_type_check",
        ),
        CheckConstraint(
            "NOT ST_IsEmpty(geometry)",
            name="exposure_geometry_check",
        ),
        CheckConstraint(
            "population_count IS NULL OR population_count >= 0",
            name="exposure_population_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), primary_key=True
    )
    boundary_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("administrative_boundaries.id"),
        nullable=True,
    )
    source_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("data_sources.id"),
        nullable=True,
    )
    asset_name: Mapped[str | None] = mapped_column(
        String(200), nullable=True
    )
    asset_type: Mapped[str] = mapped_column(
        String(60), nullable=False
    )
    asset_status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        server_default=text("'unverified'"),
    )
    population_count: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
    geometry: Mapped[Any] = mapped_column(
        Geometry(geometry_type="GEOMETRY", srid=4326, spatial_index=False),
        nullable=False,
    )
    properties: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default=text("'{}'::jsonb")
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=False),
        nullable=False,
        server_default=func.current_timestamp(),
    )
