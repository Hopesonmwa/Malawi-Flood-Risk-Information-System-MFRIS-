from pathlib import Path
from math import isclose

from app.models.assessment_run import AssessmentRun
from app.models.environmental_layer import EnvironmentalLayer
from app.services.assessment_persistence import persist_assessment
from app.services.gis_validation import inspect_gis_file

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_ROOT = (PROJECT_ROOT / "data").resolve()

REQUIRED_FACTORS = {
    "rainfall_runoff": {
        "elevation", "slope", "rainfall", "hydrology", "land_cover", "soil"
    },
    "lake_shore_inundation": {
        "elevation", "rainfall", "shoreline", "land_cover"
    },
}


def process_validated_assessment(db, assessment_id: int):
    assessment = db.get(AssessmentRun, assessment_id)
    if assessment is None:
        raise ValueError("Assessment not found.")

    required = REQUIRED_FACTORS.get(assessment.hazard_type)
    if required is None:
        raise ValueError("Unsupported assessment hazard type.")

    weights = assessment.model_weights
    if not isinstance(weights, dict) or set(weights) != required:
        raise ValueError(
            "Assessment weights must contain exactly the required hazard factors."
        )

    try:
        weights = {key: float(value) for key, value in weights.items()}
    except (TypeError, ValueError):
        raise ValueError("Assessment weights must be numeric.") from None

    if any(not 0 <= value <= 1 for value in weights.values()):
        raise ValueError("Each factor weight must be between 0 and 1.")

    if not isclose(sum(weights.values()), 1.0, rel_tol=0, abs_tol=1e-8):
        raise ValueError("Factor weights must sum to 1.0.")

    layers = (
        db.query(EnvironmentalLayer)
        .filter(EnvironmentalLayer.processing_status == "validated")
        .order_by(EnvironmentalLayer.id)
        .all()
    )

    raster_paths = {}
    for factor in sorted(required):
        selected_path = None

        for layer in layers:
            if str(layer.factor_type).lower() != factor or not layer.file_path:
                continue

            candidate = Path(layer.file_path)
            if not candidate.is_absolute():
                candidate = PROJECT_ROOT / candidate

            try:
                candidate = candidate.resolve()
                candidate.relative_to(DATA_ROOT)
            except (ValueError, OSError):
                continue

            if not candidate.is_file() or candidate.suffix.lower() not in {
                ".tif", ".tiff"
            }:
                continue

            report = inspect_gis_file(str(candidate))
            if report.get("valid"):
                selected_path = candidate
                break

        if selected_path is None:
            raise ValueError(
                f"No readable, validated raster is registered for factor '{factor}'."
            )

        raster_paths[factor] = str(selected_path)

    return persist_assessment(
        db=db,
        assessment_id=assessment_id,
        raster_paths=raster_paths,
        factor_weights=weights,
    )
