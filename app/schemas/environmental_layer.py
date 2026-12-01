from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


FactorType = Literal[
    "elevation", "slope", "rainfall", "soil", "land_cover",
    "hydrology", "shoreline", "population", "other"
]


class EnvironmentalLayerCreate(BaseModel):
    layer_name: str = Field(min_length=1, max_length=200)
    factor_type: FactorType
    source_id: int | None = Field(default=None, gt=0)
    file_path: str = Field(min_length=1, max_length=10000)
    original_crs: str | None = Field(default=None, max_length=50)
    resolution_description: str | None = Field(default=None, max_length=100)
    measurement_unit: str | None = Field(default=None, max_length=50)
    observation_start: date | None = None
    observation_end: date | None = None
    metadata_json: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_observation_dates(self):
        if (
            self.observation_start is not None
            and self.observation_end is not None
            and self.observation_start > self.observation_end
        ):
            raise ValueError("observation_start must not be after observation_end")
        return self


class EnvironmentalLayerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    layer_name: str
    factor_type: str
    source_id: int | None
    file_path: str
    original_crs: str | None
    resolution_description: str | None
    measurement_unit: str | None
    observation_start: date | None
    observation_end: date | None
    processing_status: str
    metadata_json: dict[str, Any]
    created_at: datetime
