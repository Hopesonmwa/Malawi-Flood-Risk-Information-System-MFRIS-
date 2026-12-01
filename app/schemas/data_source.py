from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class DataSourceCreate(BaseModel):
    dataset_name: str = Field(min_length=1, max_length=250)
    provider: str | None = Field(default=None, max_length=200)
    source_url: str | None = None
    publication_date: date | None = None
    acquisition_date: date | None = None
    licence: str | None = None
    description: str | None = None
    original_filename: str | None = Field(default=None, max_length=255)
    file_path: str | None = None
    checksum_sha256: str | None = Field(
        default=None,
        pattern=r"^[a-fA-F0-9]{64}$"
    )


class DataSourceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dataset_name: str
    provider: str | None
    source_url: str | None
    publication_date: date | None
    acquisition_date: date | None
    licence: str | None
    description: str | None
    original_filename: str | None
    file_path: str | None
    checksum_sha256: str | None
    created_at: datetime
