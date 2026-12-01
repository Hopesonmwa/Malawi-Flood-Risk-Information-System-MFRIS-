from pathlib import Path
from typing import Any

import geopandas as gpd
from shapely.geometry import MultiPolygon, Polygon


BOUNDARY_FOLDER = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "raw"
    / "boundaries"
)

SUPPORTED_BOUNDARY_FORMATS = {".shp", ".gpkg", ".geojson", ".json"}


def validate_boundary_file(file_path: str) -> dict[str, Any]:
    """Validate a real administrative boundary GIS file without importing it."""

    folder = BOUNDARY_FOLDER.resolve()
    candidate = Path(file_path)

    if not candidate.is_absolute():
        candidate = folder / candidate

    try:
        resolved = candidate.resolve(strict=True)
        resolved.relative_to(folder)
    except (OSError, ValueError):
        return {
            "valid": False,
            "issues": [
                "File must exist inside data/raw/boundaries."
            ],
        }

    if not resolved.is_file():
        return {
            "valid": False,
            "issues": ["The specified path is not a file."],
        }

    if resolved.suffix.lower() not in SUPPORTED_BOUNDARY_FORMATS:
        return {
            "valid": False,
            "issues": ["Unsupported boundary file format."],
        }

    try:
        data = gpd.read_file(resolved)

        issues = []

        if data.empty:
            issues.append("The boundary dataset contains no features.")

        if data.crs is None:
            issues.append("The dataset has no coordinate reference system.")

        if data.empty or "geometry" not in data.columns:
            issues.append("No boundary geometries were found.")
            geometry_types = []
        else:
            geometries = data.geometry
            geometry_types = sorted(
                str(value)
                for value in geometries.geom_type.dropna().unique()
            )

            if geometries.isna().any():
                issues.append("Some features have missing geometries.")

            for index, geometry in geometries.items():
                if geometry is None or geometry.is_empty:
                    continue

                if not isinstance(geometry, (Polygon, MultiPolygon)):
                    issues.append(
                        f"Feature {index} is not a Polygon or MultiPolygon."
                    )
                    break

                if not geometry.is_valid:
                    issues.append(
                        f"Feature {index} has invalid geometry."
                    )
                    break

        return {
            "valid": len(issues) == 0,
            "file_name": resolved.name,
            "feature_count": int(len(data)),
            "crs": str(data.crs) if data.crs else None,
            "geometry_types": geometry_types,
            "columns": [str(column) for column in data.columns],
            "issues": issues,
            "target_crs": "EPSG:4326",
        }

    except Exception as error:
        return {
            "valid": False,
            "issues": [
                f"Could not read boundary file: "
                f"{type(error).__name__}: {error}"
            ],
        }
