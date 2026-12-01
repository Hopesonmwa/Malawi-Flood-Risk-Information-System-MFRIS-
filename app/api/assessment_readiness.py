from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.administrative_boundary import AdministrativeBoundary
from app.models.environmental_layer import EnvironmentalLayer
from app.services.gis_validation import inspect_gis_file

router = APIRouter(
    prefix="/api/assessment-readiness",
    tags=["Assessment Readiness"],
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_ROOT = (PROJECT_ROOT / "data").resolve()

REQUIRED_FACTORS = {
    "rainfall_runoff": [
        "elevation", "slope", "rainfall", "hydrology", "land_cover", "soil"
    ],
    "lake_shore_inundation": [
        "elevation", "rainfall", "shoreline", "land_cover"
    ],
}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def validate_layer_file(file_path):
    if not file_path:
        return False, ["No GIS file path registered."]

    candidate = Path(file_path)
    if not candidate.is_absolute():
        candidate = PROJECT_ROOT / candidate

    try:
        candidate = candidate.resolve()
        candidate.relative_to(DATA_ROOT)
    except (ValueError, OSError):
        return False, ["File path is outside the project data directory."]

    report = inspect_gis_file(str(candidate))
    return report["valid"], report["issues"]


@router.get("")
def check_assessment_readiness(
    boundary_id: int | None = Query(default=None, gt=0),
    hazard_type: str = Query(
        default="rainfall_runoff",
        pattern="^(rainfall_runoff|lake_shore_inundation)$",
    ),
    db: Session = Depends(get_db),
):
    if boundary_id is not None:
        boundary = db.get(AdministrativeBoundary, boundary_id)
        if boundary is None:
            raise HTTPException(
                status_code=404,
                detail="Administrative boundary not found",
            )
        boundaries = [boundary]
    else:
        boundaries = (
            db.query(AdministrativeBoundary)
            .order_by(AdministrativeBoundary.id)
            .all()
        )

    required = REQUIRED_FACTORS[hazard_type]
    valid_factors = set()
    layer_report = []

    for layer in db.query(EnvironmentalLayer).all():
        factor = str(layer.factor_type or "").lower()
        status = str(layer.processing_status or "").lower()
        file_valid, file_issues = validate_layer_file(layer.file_path)

        usable = (
            status == "validated"
            and factor in required
            and file_valid
        )

        if usable:
            valid_factors.add(factor)

        layer_report.append({
            "id": layer.id,
            "layer_name": layer.layer_name,
            "factor_type": factor,
            "status": status,
            "file_valid": file_valid,
            "usable_for_this_hazard": usable,
            "file_issues": file_issues,
        })

    missing = [factor for factor in required if factor not in valid_factors]
    boundaries_verified = bool(boundaries) and all(
        boundary.is_verified for boundary in boundaries
    )

    return {
        "hazard_type": hazard_type,
        "boundary_count": len(boundaries),
        "boundaries_verified": boundaries_verified,
        "required_factors": required,
        "validated_factors_available": sorted(valid_factors),
        "missing_validated_factors": missing,
        "environmental_layers": layer_report,
        "ready_for_assessment": boundaries_verified and not missing,
        "limitations": [
            "This endpoint checks prerequisites; it does not calculate flood risk.",
            "Readable files and validated statuses do not prove scientific suitability.",
            "Geographic coverage, dates, units, resolution, and methodology still require review.",
            "No real flood-risk results are produced by this endpoint.",
        ],
    }
