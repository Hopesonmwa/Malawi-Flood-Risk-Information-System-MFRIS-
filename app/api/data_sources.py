from hashlib import sha256
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.data_source import DataSource
from app.schemas.data_source import DataSourceCreate, DataSourceRead

router = APIRouter(
    prefix="/api/data-sources",
    tags=["Data Sources"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=list[DataSourceRead])
def list_data_sources(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    statement = (
        select(DataSource)
        .order_by(DataSource.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())


@router.get("/{source_id}", response_model=DataSourceRead)
def get_data_source(
    source_id: int,
    db: Session = Depends(get_db),
):
    source = db.get(DataSource, source_id)
    if source is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    return source


@router.post("", response_model=DataSourceRead, status_code=201)
def create_data_source(
    request: DataSourceCreate,
    db: Session = Depends(get_db),
):
    values = request.model_dump()

    # If a local file is supplied, verify it stays inside this project's
    # data directory before calculating its checksum.
    if values["file_path"]:
        project_data = (Path(__file__).resolve().parents[2] / "data").resolve()
        candidate = Path(values["file_path"])

        if not candidate.is_absolute():
            candidate = project_data / candidate

        try:
            resolved = candidate.resolve(strict=True)
            resolved.relative_to(project_data)
        except (OSError, ValueError):
            raise HTTPException(
                status_code=422,
                detail="file_path must point to an existing file inside the project data directory",
            )

        if not resolved.is_file():
            raise HTTPException(
                status_code=422,
                detail="file_path must point to a file",
            )

        digest = sha256()
        with resolved.open("rb") as file:
            for chunk in iter(lambda: file.read(1024 * 1024), b""):
                digest.update(chunk)

        actual_checksum = digest.hexdigest()
        supplied_checksum = values["checksum_sha256"]

        if supplied_checksum and supplied_checksum.lower() != actual_checksum:
            raise HTTPException(
                status_code=422,
                detail="Provided checksum does not match the file",
            )

        values["checksum_sha256"] = actual_checksum
        values["file_path"] = str(resolved)

    source = DataSource(**values)
    try:
        db.add(source)
        db.commit()
        db.refresh(source)
        return source
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not register data source",
        ) from error
