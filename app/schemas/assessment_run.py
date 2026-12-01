from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


HazardType = Literal["rainfall_runoff", "lake_shore_inundation"]


class AssessmentCreate(BaseModel):
    boundary_id: int = Field(gt=0)
    assessment_name: str = Field(min_length=1, max_length=250)
    hazard_type: HazardType
    model_version: str = Field(default="1.0.0", min_length=1, max_length=50)
    model_weights: dict[str, Any] = Field(default_factory=dict)
    methodology: dict[str, Any] = Field(default_factory=dict)
    limitations: str | None = None


class AssessmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    boundary_id: int
    assessment_name: str
    hazard_type: str
    model_version: str
    assessment_status: str
    assessment_date: datetime | None
    completion_date: datetime | None
    model_weights: dict[str, Any]
    methodology: dict[str, Any]
    limitations: str | None
    created_at: datetime
