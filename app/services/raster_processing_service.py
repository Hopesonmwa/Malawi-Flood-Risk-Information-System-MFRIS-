from pathlib import Path
import json

from sqlalchemy import func

from app.analysis.raster_pipeline import calculate_raster_fsi
from app.models.assessment_run import AssessmentRun
from app.models.administrative_boundary import AdministrativeBoundary
from app.models.environmental_layer import EnvironmentalLayer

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


def process_assessment_preview(db, assessment_id: int):
    assessment = db.get(AssessmentRun, assessment_id)
    if assessment is None:
        raise ValueError("Assessment not found.")

    boundary = db.get(AdministrativeBoundary, assessment.boundary_id)
    if boundary is None:
        raise ValueError("Assessment boundary not found.")
    if not boundary.is_verified:
        raise ValueError("Boundary must be verified before processing.")

    hazard = assessment.hazard_type
    if hazard not in REQUIRED_FACTORS:
        raise ValueError("Unsupported assessment hazard type.")

    required = REQUIRED_FACTORS[hazard]
    layers = (
        db.query(EnvironmentalLayer)
        .filter(EnvironmentalLayer.processing_status == "validated")
        .order_by(EnvironmentalLayer.id)
        .all()
    )

    raster_paths = {}
    for factor in required:
        candidates = [
            layer for layer in layers
            if str(layer.factor_type).lower() == factor and layer.file_path
        ]
        selected = None

        for layer in candidates:
            candidate = Path(layer.file_path)
            if not candidate.is_absolute():
                candidate = PROJECT_ROOT / candidate

            try:
                candidate = candidate.resolve()
                candidate.relative_to(DATA_ROOT)
            except (ValueError, OSError):
                continue

            if candidate.is_file() and candidate.suffix.lower() in {
                ".tif", ".tiff"
            }:
                selected = candidate
                break

        if selected is None:
            raise ValueError(
                f"Missing usable validated raster for required factor: {factor}"
            )

        raster_paths[factor] = str(selected)

    weights = assessment.model_weights or {}
    if not isinstance(weights, dict):
        raise ValueError("Assessment model_weights must be a factor-weight object.")

    try:
        weights = {factor: float(weights[factor]) for factor in required}
    except (KeyError, TypeError, ValueError):
        raise ValueError(
            "Assessment must define a numeric weight for every required factor."
        ) from None

    boundary_json = (
        db.query(func.ST_AsGeoJSON(AdministrativeBoundary.geometry))
        .filter(AdministrativeBoundary.id == boundary.id)
        .scalar()
    )
    if not boundary_json:
        raise ValueError("Boundary geometry is missing.")

    result = calculate_raster_fsi(
        raster_paths=raster_paths,
        factor_weights=weights,
        boundary_geojson=json.loads(boundary_json),
    )

    result["assessment_id"] = assessment.id
    result["boundary_id"] = boundary.id
    result["saved_to_database"] = False
    result["limitations"].append(
        "This preview does not create or update assessment or zone records."
    )
    return result
