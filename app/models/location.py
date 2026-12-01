from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Float,
    String,
    func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from geoalchemy2 import Geometry

from app.models.base import Base


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True
    )

    location_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    location_type: Mapped[str] = mapped_column(
        String(60),
        nullable=False
    )

    boundary_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("administrative_boundaries.id")
    )

    latitude: Mapped[float | None] = mapped_column(Float)

    longitude: Mapped[float | None] = mapped_column(Float)

    geometry = mapped_column(
        Geometry("POINT", srid=4326),
        nullable=True
    )

    source_name: Mapped[str | None] = mapped_column(
        String(200)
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

    boundary = relationship(
        "AdministrativeBoundary",
        backref="locations"
    )
