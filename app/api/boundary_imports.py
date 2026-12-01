from pathlib import Path

import geopandas as gpd
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from shapely.geometry import MultiPolygon, Polygon
from shapely.ops import unary_union
from geoalchemy2.elements import WKTElement
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.administrative_boundary import AdministrativeBoundary
from app.models.data_source import DataSource
from app.services.boundary_import import (
    BOUNDARY_FOLDER,
    validate_boundary_file,
)


router = APIRouter(
    prefix="/api/boundaries",
    tags=["Administrative Boundaries"],
)


class BoundaryImportRequest(BaseModel):
    file_path: str = Field(min_length=1, max_length=1000)
    boundary_name: str = Field(min_length=1, max_length=200)
    boundary_type: str = Field(min_length=1, max_length=50)
    source_id: int = Field(gt=0)
    parent_id: int | None = Field(default=None, gt=0)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/import", status_code=201)
def import_boundary(
    request: BoundaryImportRequest,
    db: Session = Depends(get_db),
):
    # Validate the GIS file before reading or writing any records.
    report = validate_boundary_file(request.file_path)

    if not report.get("valid", False):
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Boundary file failed validation.",
                "report": report,
            },
        )

    folder = BOUNDARY_FOLDER.resolve()
    candidate = Path(request.file_path)

    if not candidate.is_absolute():
        candidate = folder / candidate

    try:
        resolved = candidate.resolve(strict=True)
        resolved.relative_to(folder)
    except (OSError, ValueError):
        raise HTTPException(
            status_code=422,
            detail="File must exist inside data/raw/boundaries.",
        )

    source = db.get(DataSource, request.source_id)
    if source is None:
        raise HTTPException(
            status_code=422,
            detail="The specified data-source record does not exist.",
        )

    if request.parent_id is not None:
        parent = db.get(AdministrativeBoundary, request.parent_id)
        if parent is None:
            raise HTTPException(
                status_code=422,
                detail="The specified parent boundary does not exist.",
            )

    duplicate = db.scalar(
        select(AdministrativeBoundary.id).where(
            AdministrativeBoundary.boundary_name
            == request.boundary_name.strip(),
            AdministrativeBoundary.boundary_type
            == request.boundary_type.strip(),
        ).limit(1)
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=409,
            detail="A boundary with this name and type already exists.",
        )

    try:
        data = gpd.read_file(resolved)

        # Standardize coordinates and combine features into one boundary.
        geographic = data.to_crs(epsg=4326)
        merged = unary_union(list(geographic.geometry))

        if merged.is_empty or not merged.is_valid:
            raise HTTPException(
                status_code=422,
                detail="Combined boundary geometry is empty or invalid.",
            )

        if isinstance(merged, Polygon):
            merged = MultiPolygon([merged])
        elif not isinstance(merged, MultiPolygon):
            raise HTTPException(
                status_code=422,
                detail="Combined geometry is not a Polygon or MultiPolygon.",
            )

        # UTM zone 36S is appropriate for area measurement in the Likoma area.
        projected = gpd.GeoSeries([merged], crs="EPSG:4326").to_crs(
            epsg=32736
        )
        area_km2 = float(projected.iloc[0].area / 1_000_000)

        if area_km2 <= 0:
            raise HTTPException(
                status_code=422,
                detail="Calculated boundary area must be positive.",
            )

        boundary = AdministrativeBoundary(
            boundary_name=request.boundary_name.strip(),
            boundary_type=request.boundary_type.strip(),
            parent_id=request.parent_id,
            source_id=request.source_id,
            area_km2=round(area_km2, 4),
            geometry=WKTElement(merged.wkt, srid=4326),
            is_verified=False,
        )

        db.add(boundary)
        db.commit()
        db.refresh(boundary)

        return {
            "message": "Boundary imported; independent verification is still required.",
            "boundary_id": boundary.id,
            "boundary_name": boundary.boundary_name,
            "boundary_type": boundary.boundary_type,
            "source_id": boundary.source_id,
            "parent_id": boundary.parent_id,
            "area_km2": float(boundary.area_km2),
            "crs": "EPSG:4326",
            "geometry_type": "MULTIPOLYGON",
            "is_verified": boundary.is_verified,
        }

    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while importing the boundary.",
        ) from error
    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=f"Could not prepare boundary geometry: {type(error).__name__}.",
        ) from error
