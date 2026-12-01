from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Recommendation(Base):
    __tablename__ = "recommendations"

    __table_args__ = (
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'urgent')",
            name="recommendation_priority_check",
        ),
        CheckConstraint(
            "recommendation_type IN "
            "('preparedness', 'evacuation', 'land_use', "
            "'infrastructure', 'monitoring', 'other')",
            name="recommendation_type_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), primary_key=True
    )
    assessment_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("assessment_runs.id"),
        nullable=False,
    )
    zone_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("susceptibility_zones.id"),
        nullable=True,
    )
    recommendation_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )
    priority: Mapped[str] = mapped_column(
        String(30), nullable=False
    )
    recommendation_text: Mapped[str] = mapped_column(
        Text, nullable=False
    )
    target_group: Mapped[str | None] = mapped_column(
        String(150), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=False),
        nullable=False,
        server_default=func.current_timestamp(),
    )
