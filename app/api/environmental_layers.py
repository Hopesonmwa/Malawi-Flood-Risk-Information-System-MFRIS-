from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.environmental_layer import EnvironmentalLayer
from app.schemas.environmental_layer import (
    EnvironmentalLayerCreate,
    EnvironmentalLayerRead,
)

router = APIRouter(
    prefix="/api/environmental-layers",
    tags=["Environmental Layers"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=list[EnvironmentalLayerRead])
def list_environmental_layers(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    factor_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(EnvironmentalLayer)

    if factor_type is not None:
        allowed = {
            "elevation", "slope", "rainfall", "soil", "land_cover",
            "hydrology", "shoreline", "population", "other",
        }
        if factor_type not in allowed:
            raise HTTPException(status_code=422, detail="Unsupported factor_type")
        query = query.filter(EnvironmentalLayer.factor_type == factor_type)

    return (
        query.order_by(EnvironmentalLayer.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{layer_id}", response_model=EnvironmentalLayerRead)
def get_environmental_layer(
    layer_id: int,
    db: Session = Depends(get_db),
):
    layer = db.get(EnvironmentalLayer, layer_id)
    if layer is None:
        raise HTTPException(status_code=404, detail="Environmental layer not found")
    return layer


@router.post(
    "",
    response_model=EnvironmentalLayerRead,
    status_code=201,
)
def register_environmental_layer(
    payload: EnvironmentalLayerCreate,
    db: Session = Depends(get_db),
):
    layer = EnvironmentalLayer(
        layer_name=payload.layer_name.strip(),
        factor_type=payload.factor_type,
        source_id=payload.source_id,
        file_path=payload.file_path.strip(),
        original_crs=payload.original_crs,
        resolution_description=payload.resolution_description,
        measurement_unit=payload.measurement_unit,
        observation_start=payload.observation_start,
        observation_end=payload.observation_end,
        processing_status="registered",
        metadata_json=payload.metadata_json,
    )

    if not layer.layer_name or not layer.file_path:
        raise HTTPException(
            status_code=422,
            detail="layer_name and file_path must not be blank",
        )

    try:
        db.add(layer)
        db.commit()
        db.refresh(layer)
        return layer
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Could not register the layer. Check source_id and supplied data.",
        ) from error
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while registering the environmental layer.",
        ) from error
