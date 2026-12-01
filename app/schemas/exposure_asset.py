from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


AssetType = Literal[
    "building",
    "road",
    "health_facility",
    "school",
    "market",
    "port",
    "population_area",
    "other",
]

AssetStatus = Literal[
    "active",
    "inactive",
    "unverified",
]


class ExposureAssetCreate(BaseModel):
    boundary_id: int | None = Field(default=None, gt=0)
    source_id: int | None = Field(default=None, gt=0)
    asset_name: str | None = Field(default=None, max_length=200)
    asset_type: AssetType
    asset_status: AssetStatus = "unverified"
    population_count: int | None = Field(default=None, ge=0)
    geometry: dict[str, Any]
    properties: dict[str, Any] = Field(default_factory=dict)
    is_verified: bool = False


class ExposureAssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    boundary_id: int | None
    source_id: int | None
    asset_name: str | None
    asset_type: str
    asset_status: str
    population_count: int | None
    properties: dict[str, Any]
    is_verified: bool
    created_at: datetime
