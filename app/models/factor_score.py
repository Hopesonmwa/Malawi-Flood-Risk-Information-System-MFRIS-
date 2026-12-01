from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger, CheckConstraint, DateTime, ForeignKey,
    Identity, Numeric, String, Text, func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class FactorScore(Base):
    __tablename__ = "factor_scores"

    __table_args__ = (
        CheckConstraint(
            "standardized_score >= 0 AND standardized_score <= 1",
            name="factor_scores_standardized_score_check",
        ),
        CheckConstraint(
            "factor_weight >= 0 AND factor_weight <= 1",
            name="factor_scores_factor_weight_check",
        ),
        CheckConstraint(
            "weighted_contribution >= 0",
            name="factor_scores_weighted_contribution_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), primary_key=True
    )
    assessment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("assessment_runs.id"), nullable=False
    )
    zone_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("susceptibility_zones.id"), nullable=True
    )
    environmental_layer_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("environmental_layers.id"), nullable=True
    )
    factor_name: Mapped[str] = mapped_column(String(100), nullable=False)
    raw_value: Mapped[Decimal | None] = mapped_column(Numeric, nullable=True)
    standardized_score: Mapped[Decimal] = mapped_column(
        Numeric(8, 6), nullable=False
    )
    factor_weight: Mapped[Decimal] = mapped_column(
        Numeric(8, 6), nullable=False
    )
    weighted_contribution: Mapped[Decimal] = mapped_column(
        Numeric(12, 6), nullable=False
    )
    measurement_unit: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )
    processing_notes: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
