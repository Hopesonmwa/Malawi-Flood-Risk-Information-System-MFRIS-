from fastapi import APIRouter, Depends, HTTPException, Query
from geoalchemy2.elements import WKTElement
from shapely.geometry import shape
from sqlalchemy import case, func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.administrative_boundary import AdministrativeBoundary
from app.models.data_source import DataSource
from app.models.exposure_asset import ExposureAsset
from app.schemas.exposure_asset import (
    AssetStatus,
    AssetType,
    ExposureAssetCreate,
    ExposureAssetRead,
)


router = APIRouter(
    prefix="/api/exposure-assets",
    tags=["Exposure Assets"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=list[ExposureAssetRead])
def list_exposure_assets(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    boundary_id: int | None = Query(default=None, gt=0),
    asset_type: AssetType | None = None,
    asset_status: AssetStatus | None = None,
    db: Session = Depends(get_db),
):
    statement = select(ExposureAsset).order_by(ExposureAsset.id)

    if boundary_id is not None:
        statement = statement.where(
            ExposureAsset.boundary_id == boundary_id
        )

    if asset_type is not None:
        statement = statement.where(
            ExposureAsset.asset_type == asset_type
        )

    if asset_status is not None:
        statement = statement.where(
            ExposureAsset.asset_status == asset_status
        )

    statement = statement.offset(offset).limit(limit)
    return list(db.scalars(statement).all())




@router.get("/summary")
def get_exposure_summary(
    boundary_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    """Summarize registered assets without claiming flood exposure."""

    filters = []
    if boundary_id is not None:
        if db.get(AdministrativeBoundary, boundary_id) is None:
            raise HTTPException(
                status_code=404,
                detail="Administrative boundary not found.",
            )
        filters.append(ExposureAsset.boundary_id == boundary_id)

    statement = (
        select(
            ExposureAsset.asset_type,
            ExposureAsset.asset_status,
            func.count(ExposureAsset.id).label("asset_count"),
            func.coalesce(
                func.sum(ExposureAsset.population_count), 0
            ).label("population_total"),
            func.count(
                case((ExposureAsset.is_verified.is_(True), 1))
            ).label("verified_count"),
        )
        .group_by(
            ExposureAsset.asset_type,
            ExposureAsset.asset_status,
        )
        .order_by(
            ExposureAsset.asset_type,
            ExposureAsset.asset_status,
        )
    )

    if filters:
        statement = statement.where(*filters)

    rows = db.execute(statement).mappings().all()

    summaries = [
        {
            "asset_type": row["asset_type"],
            "asset_status": row["asset_status"],
            "asset_count": int(row["asset_count"]),
            "population_total": int(row["population_total"]),
            "verified_count": int(row["verified_count"]),
        }
        for row in rows
    ]

    return {
        "boundary_id": boundary_id,
        "total_assets": sum(item["asset_count"] for item in summaries),
        "total_population_count": sum(
            item["population_total"] for item in summaries
        ),
        "verified_assets": sum(
            item["verified_count"] for item in summaries
        ),
        "unverified_assets": sum(
            item["asset_count"] - item["verified_count"]
            for item in summaries
        ),
        "summaries": summaries,
        "interpretation": (
            "Counts describe registered asset records only. "
            "They do not establish flood exposure. Population totals "
            "include only recorded non-null population counts."
        ),
    }

@router.get("/{asset_id}", response_model=ExposureAssetRead)
def get_exposure_asset(
    asset_id: int,
    db: Session = Depends(get_db),
):
    asset = db.get(ExposureAsset, asset_id)

    if asset is None:
        raise HTTPException(
            status_code=404,
            detail="Exposure asset not found.",
        )

    return asset


@router.post("", response_model=ExposureAssetRead, status_code=201)
def create_exposure_asset(
    request: ExposureAssetCreate,
    db: Session = Depends(get_db),
):
    if request.boundary_id is not None:
        if db.get(AdministrativeBoundary, request.boundary_id) is None:
            raise HTTPException(
                status_code=422,
                detail="The specified administrative boundary does not exist.",
            )

    if request.source_id is not None:
        if db.get(DataSource, request.source_id) is None:
            raise HTTPException(
                status_code=422,
                detail="The specified data source does not exist.",
            )

    try:
        geometry = shape(request.geometry)
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Invalid GeoJSON geometry.",
        ) from error

    if geometry.is_empty:
        raise HTTPException(
            status_code=422,
            detail="Geometry must not be empty.",
        )

    if not geometry.is_valid:
        raise HTTPException(
            status_code=422,
            detail="Geometry is invalid.",
        )

    if geometry.geom_type not in {
        "Point",
        "MultiPoint",
        "LineString",
        "MultiLineString",
        "Polygon",
        "MultiPolygon",
        "GeometryCollection",
    }:
        raise HTTPException(
            status_code=422,
            detail="Unsupported geometry type.",
        )

    min_x, min_y, max_x, max_y = geometry.bounds

    if (
        min_x < -180 or max_x > 180
        or min_y < -90 or max_y > 90
    ):
        raise HTTPException(
            status_code=422,
            detail=(
                "Coordinates must be longitude/latitude in EPSG:4326. "
                "Reproject the source data before submitting it."
            ),
        )

    asset = ExposureAsset(
        boundary_id=request.boundary_id,
        source_id=request.source_id,
        asset_name=request.asset_name,
        asset_type=request.asset_type,
        asset_status=request.asset_status,
        population_count=request.population_count,
        geometry=WKTElement(geometry.wkt, srid=4326),
        properties=request.properties,
        is_verified=request.is_verified,
    )

    try:
        db.add(asset)
        db.commit()
        db.refresh(asset)
        return asset
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save the exposure asset.",
        ) from error
