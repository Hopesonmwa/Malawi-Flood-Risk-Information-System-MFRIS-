from pydantic import BaseModel, ConfigDict, Field


class AdministrativeBoundaryCreate(BaseModel):
    boundary_name: str = Field(min_length=1, max_length=200)
    boundary_type: str = Field(min_length=1, max_length=50)
    parent_id: int | None = Field(default=None, gt=0)
    source_id: int | None = Field(default=None, gt=0)
    is_verified: bool = False


class AdministrativeBoundaryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    boundary_name: str
    boundary_type: str
    parent_id: int | None
    source_id: int | None
    area_km2: float | None
    is_verified: bool
