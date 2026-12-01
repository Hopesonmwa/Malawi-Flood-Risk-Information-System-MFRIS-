from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from geoalchemy2 import Geometry

from app.models.base import Base


class AdministrativeBoundary(Base):
    __tablename__ = "administrative_boundaries"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True
    )

    boundary_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    boundary_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    parent_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("administrative_boundaries.id")
    )

    source_id: Mapped[int | None] = mapped_column(BigInteger)

    area_km2: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 4)
    )

    geometry: Mapped[object] = mapped_column(
        Geometry("MULTIPOLYGON", srid=4326),
        nullable=False
    )

    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    parent = relationship(
        "AdministrativeBoundary",
        remote_side="AdministrativeBoundary.id",
        back_populates="children"
    )

    children = relationship(
        "AdministrativeBoundary",
        back_populates="parent"
    )
