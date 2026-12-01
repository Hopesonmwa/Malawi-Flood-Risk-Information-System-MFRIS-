from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column
from geoalchemy2 import Geometry

from app.models.base import Base


class SusceptibilityZone(Base):
    __tablename__ = "susceptibility_zones"

    __table_args__ = (
        CheckConstraint(
            "area_km2 IS NULL OR area_km2 >= 0",
            name="susceptibility_area_check",
        ),
        CheckConstraint(
            "susceptibility_class IN "
            "('very_low', 'low', 'moderate', 'high', 'very_high')",
            name="susceptibility_class_check",
        ),
        CheckConstraint(
            "NOT ST_IsEmpty(geometry)",
            name="susceptibility_geometry_check",
        ),
        CheckConstraint(
            "hazard_type IN ('rainfall_runoff', 'lake_shore_inundation')",
            name="susceptibility_hazard_check",
        ),
        CheckConstraint(
            "susceptibility_score >= 0 AND susceptibility_score <= 1",
            name="susceptibility_score_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    assessment_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("assessment_runs.id", ondelete="CASCADE"),
        nullable=False,
    )

    zone_name: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    hazard_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    susceptibility_score: Mapped[Decimal] = mapped_column(
        Numeric(8, 6),
        nullable=False,
    )

    susceptibility_class: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    geometry: Mapped[object] = mapped_column(
        Geometry(
            geometry_type="MULTIPOLYGON",
            srid=4326,
            spatial_index=False,
        ),
        nullable=False,
    )

    area_km2: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 4),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
