from math import isclose
from pathlib import Path
from typing import Any

import numpy as np
import rasterio
from rasterio.features import shapes
from shapely.geometry import shape, mapping

from app.analysis.susceptibility import calculate_fsi


def calculate_raster_fsi(
    raster_paths: dict[str, str],
    factor_weights: dict[str, float],
    boundary_geojson: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Calculate FSI from aligned, normalized, real environmental rasters.

    Every raster must:
    - exist and be readable;
    - use EPSG:4326;
    - have one band;
    - share identical dimensions and grid;
    - contain only normalized valid values in [0, 1].

    No missing values are imputed. This function does not save database
    records and does not claim calibrated flood probability.
    """
    if not raster_paths:
        raise ValueError("No environmental raster paths were supplied.")

    if set(raster_paths) != set(factor_weights):
        raise ValueError(
            "Raster factor names and weight names must match exactly."
        )

    reference = None
    arrays = {}
    valid_masks = {}

    for factor, filename in raster_paths.items():
        path = Path(filename).resolve()

        if not path.is_file():
            raise ValueError(f"Raster file for '{factor}' does not exist.")

        with rasterio.open(path) as dataset:
            if dataset.count != 1:
                raise ValueError(f"Raster '{factor}' must contain exactly one band.")

            if dataset.crs is None or dataset.crs.to_epsg() != 4326:
                raise ValueError(
                    f"Raster '{factor}' must use EPSG:4326. "
                    "Reproject it explicitly before analysis."
                )

            if dataset.width < 1 or dataset.height < 1:
                raise ValueError(f"Raster '{factor}' has no pixels.")

            grid = (
                dataset.width,
                dataset.height,
                dataset.transform,
                dataset.crs,
            )

            if reference is None:
                reference = grid
            elif grid != reference:
                raise ValueError(
                    f"Raster '{factor}' is not aligned with the other rasters."
                )

            band = dataset.read(1, masked=True)
            values = np.asarray(band.data, dtype=np.float64)
            valid = ~np.ma.getmaskarray(band)
            valid &= np.isfinite(values)

            if not valid.any():
                raise ValueError(f"Raster '{factor}' contains no valid pixels.")

            if np.any((values[valid] < 0.0) | (values[valid] > 1.0)):
                raise ValueError(
                    f"Raster '{factor}' contains values outside [0, 1]. "
                    "Standardize the factor using a documented method first."
                )

            arrays[factor] = values
            valid_masks[factor] = valid

    common_mask = np.logical_and.reduce(list(valid_masks.values()))

    if not common_mask.any():
        raise ValueError("The rasters have no overlapping valid pixels.")

    total_weight = sum(float(value) for value in factor_weights.values())
    if not isclose(total_weight, 1.0, rel_tol=0.0, abs_tol=1e-8):
        raise ValueError("Factor weights must sum to 1.0.")

    fsi = np.zeros(reference[1::-1], dtype=np.float64)

    for factor, values in arrays.items():
        weight = float(factor_weights[factor])
        if not np.isfinite(weight) or not 0.0 <= weight <= 1.0:
            raise ValueError(f"Invalid weight for '{factor}'.")
        fsi += values * weight

    classes = np.zeros(fsi.shape, dtype=np.uint8)
    classes[common_mask & (fsi <= 0.20)] = 1
    classes[common_mask & (fsi > 0.20) & (fsi <= 0.40)] = 2
    classes[common_mask & (fsi > 0.40) & (fsi <= 0.60)] = 3
    classes[common_mask & (fsi > 0.60) & (fsi <= 0.80)] = 4
    classes[common_mask & (fsi > 0.80)] = 5

    class_names = {
        1: "very_low",
        2: "low",
        3: "moderate",
        4: "high",
        5: "very_high",
    }

    features = []
    transform = reference[2]

    for geometry, class_value in shapes(
        classes,
        mask=common_mask,
        transform=transform,
    ):
        class_number = int(class_value)
        if class_number not in class_names:
            continue

        polygon = shape(geometry)

        if boundary_geojson is not None:
            boundary = shape(boundary_geojson)
            polygon = polygon.intersection(boundary)

        if polygon.is_empty:
            continue

        if not polygon.is_valid:
            raise ValueError(
                "Polygonization produced invalid geometry; review the input rasters."
            )

        features.append({
            "type": "Feature",
            "geometry": mapping(polygon),
            "properties": {
                "susceptibility_class": class_names[class_number],
                "class_code": class_number,
                "mean_fsi": round(float(fsi[common_mask & (
                    classes == class_number
                )].mean()), 6),
                "thresholds_status": "provisional_unvalidated",
            },
        })

    return {
        "type": "FeatureCollection",
        "crs": "EPSG:4326",
        "factor_names": list(raster_paths),
        "factor_weights": {
            name: float(weight) for name, weight in factor_weights.items()
        },
        "valid_pixel_count": int(common_mask.sum()),
        "zones_generated": len(features),
        "features": features,
        "method": "weighted_linear_overlay",
        "thresholds_status": "provisional_unvalidated",
        "limitations": [
            "Input rasters must be prepared and standardized using documented methods.",
            "The output is a susceptibility index, not flood probability or water depth.",
            "Thresholds require local calibration and independent validation.",
            "Boundary clipping is only applied when a boundary GeoJSON is supplied.",
            "Results are not saved to the database by this function.",
        ],
    }
