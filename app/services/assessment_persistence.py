from datetime import datetime, timezone

import numpy as np
from pyproj import Transformer
from rasterio import open as open_raster
from shapely.geometry import shape, Polygon, MultiPolygon, GeometryCollection
from shapely.ops import transform as transform_geometry
from geoalchemy2.shape import from_shape
from sqlalchemy import func

from app.analysis.raster_pipeline import calculate_raster_fsi
from app.models.assessment_run import AssessmentRun
from app.models.administrative_boundary import AdministrativeBoundary
from app.models.susceptibility_zone import SusceptibilityZone
from app.models.factor_score import FactorScore




def _as_multipolygon(geometry):
    """Return valid polygonal geometry in MultiPolygon form."""
    if geometry.is_empty:
        raise ValueError("Generated zone geometry is empty.")

    if isinstance(geometry, Polygon):
        polygons = [geometry]
    elif isinstance(geometry, MultiPolygon):
        polygons = list(geometry.geoms)
    elif isinstance(geometry, GeometryCollection):
        polygons = []
        for item in geometry.geoms:
            if isinstance(item, Polygon):
                polygons.append(item)
            elif isinstance(item, MultiPolygon):
                polygons.extend(item.geoms)
    else:
        raise ValueError("Generated zone is not polygonal.")

    polygons = [item for item in polygons if not item.is_empty]
    if not polygons:
        raise ValueError("Generated zone contains no polygonal area.")

    result = MultiPolygon(polygons)
    if not result.is_valid:
        raise ValueError("Generated MultiPolygon is invalid.")
    return result


def persist_assessment(db, assessment_id: int, raster_paths: dict, factor_weights: dict):
    """Generate and atomically persist zones and assessment-level factor summaries."""
    try:
        assessment = db.get(AssessmentRun, assessment_id)
        if assessment is None:
            raise ValueError("Assessment not found.")

        boundary = db.get(AdministrativeBoundary, assessment.boundary_id)
        if boundary is None or not boundary.is_verified:
            raise ValueError("A verified assessment boundary is required.")

        if assessment.status == "completed":
            raise ValueError("Assessment is already completed.")

        existing_count = (
            db.query(SusceptibilityZone)
            .filter(SusceptibilityZone.assessment_id == assessment_id)
            .count()
        )
        if existing_count:
            raise ValueError(
                "Assessment already has saved zones; refusing duplicate processing."
            )

        if assessment.hazard_type not in {
            "rainfall_runoff", "lake_shore_inundation"
        }:
            raise ValueError("Unsupported assessment hazard type.")

        expected_weights = assessment.model_weights or {}
        for factor, weight in factor_weights.items():
            if factor not in expected_weights:
                raise ValueError(
                    "Factor weights must match the assessment configuration."
                )
            if not np.isclose(float(expected_weights[factor]), float(weight)):
                raise ValueError(
                    f"Weight mismatch for assessment factor '{factor}'."
                )

        boundary_json = (
            db.query(func.ST_AsGeoJSON(AdministrativeBoundary.geometry))
            .filter(AdministrativeBoundary.id == boundary.id)
            .scalar()
        )
        if not boundary_json:
            raise ValueError("Boundary geometry is missing.")

        import json

        preview = calculate_raster_fsi(
            raster_paths=raster_paths,
            factor_weights=factor_weights,
            boundary_geojson=json.loads(boundary_json),
        )
        if not preview["features"]:
            raise ValueError("No susceptibility zones were generated.")

        # Calculate factor means on the shared valid raster footprint.
        arrays = {}
        masks = []
        reference_grid = None

        for factor, filename in raster_paths.items():
            with open_raster(filename) as src:
                if src.count != 1 or src.crs is None or src.crs.to_epsg() != 4326:
                    raise ValueError(f"Invalid raster configuration for '{factor}'.")

                grid = (src.width, src.height, src.transform, src.crs)
                if reference_grid is None:
                    reference_grid = grid
                elif grid != reference_grid:
                    raise ValueError("Input rasters are not aligned.")

                band = src.read(1, masked=True)
                values = np.asarray(band.data, dtype=np.float64)
                valid = ~np.ma.getmaskarray(band) & np.isfinite(values)
                if not valid.any():
                    raise ValueError(f"No valid pixels in raster '{factor}'.")

                arrays[factor] = values
                masks.append(valid)

        common_mask = np.logical_and.reduce(masks)
        if not common_mask.any():
            raise ValueError("No common valid raster pixels.")

        factor_means = {
            factor: float(values[common_mask].mean())
            for factor, values in arrays.items()
        }

        transformer = Transformer.from_crs(
            "EPSG:4326", "EPSG:32736", always_xy=True
        )
        saved_zones = 0

        for feature in preview["features"]:
            properties = feature["properties"]
            polygon = _as_multipolygon(shape(feature["geometry"]))

            projected = transform_geometry(transformer.transform, polygon)
            area_km2 = projected.area / 1_000_000

            zone = SusceptibilityZone(
                assessment_id=assessment_id,
                zone_name=properties["susceptibility_class"],
                hazard_type=assessment.hazard_type,
                susceptibility_score=float(properties["mean_fsi"]),
                susceptibility_class=properties["susceptibility_class"],
                geometry=from_shape(polygon, srid=4326),
                area_km2=area_km2,
            )
            db.add(zone)
            db.flush()

            saved_zones += 1

        # Assessment-level summaries only; these are not zone-specific values.
        for factor, mean_score in factor_means.items():
            weight = float(factor_weights[factor])
            db.add(
                FactorScore(
                    assessment_id=assessment_id,
                    zone_id=None,
                    environmental_layer_id=None,
                    factor_name=factor,
                    raw_value=None,
                    standardized_score=mean_score,
                    factor_weight=weight,
                    weighted_contribution=mean_score * weight,
                    measurement_unit="normalized_0_1",
                    processing_notes=(
                        "Mean over common valid raster pixels; "
                        "assessment-level summary, not a zone-specific statistic."
                    ),
                )
            )

        assessment.status = "completed"
        assessment.completion_date = datetime.now(timezone.utc)
        db.commit()

        return {
            "assessment_id": assessment_id,
            "zones_saved": saved_zones,
            "factor_summaries_saved": len(factor_means),
            "status": "completed",
            "thresholds_status": "provisional_unvalidated",
            "saved_to_database": True,
            "limitations": preview["limitations"],
        }

    except Exception:
        db.rollback()
        raise
