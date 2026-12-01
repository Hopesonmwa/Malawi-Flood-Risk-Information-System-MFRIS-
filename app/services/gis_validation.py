from pathlib import Path
from typing import Any

import geopandas as gpd
import rasterio


VECTOR_EXTENSIONS = {".shp", ".gpkg", ".geojson", ".json", ".gml"}
RASTER_EXTENSIONS = {".tif", ".tiff"}
SUPPORTED_EXTENSIONS = VECTOR_EXTENSIONS | RASTER_EXTENSIONS


def inspect_gis_file(file_path: str) -> dict[str, Any]:
    """Inspect a local vector or raster GIS file without modifying it."""
    path = Path(file_path)

    result: dict[str, Any] = {
        "file_name": path.name,
        "file_path": str(path),
        "file_type": path.suffix.lower(),
        "valid": False,
        "issues": [],
    }

    if not path.exists() or not path.is_file():
        result["issues"].append("File does not exist.")
        return result

    extension = path.suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        result["issues"].append("Unsupported GIS file format.")
        return result

    try:
        if extension in VECTOR_EXTENSIONS:
            layer = gpd.read_file(path)

            result.update({
                "data_type": "vector",
                "feature_count": int(len(layer)),
                "crs": str(layer.crs) if layer.crs else None,
                "geometry_types": sorted(
                    str(value)
                    for value in layer.geometry.geom_type.dropna().unique()
                ),
                "columns": [str(column) for column in layer.columns],
                "bounds": (
                    [float(value) for value in layer.total_bounds]
                    if not layer.empty else None
                ),
            })

            if layer.empty:
                result["issues"].append("Vector dataset contains no features.")

            if layer.crs is None:
                result["issues"].append("Coordinate reference system is missing.")

            if not layer.empty and layer.geometry.isna().any():
                result["issues"].append("Some features have missing geometry.")

            if (
                not layer.empty
                and layer.geometry.notna().any()
                and (~layer.geometry.is_valid).any()
            ):
                result["issues"].append("Some geometries are invalid.")

        else:
            with rasterio.open(path) as dataset:
                result.update({
                    "data_type": "raster",
                    "width": dataset.width,
                    "height": dataset.height,
                    "band_count": dataset.count,
                    "crs": str(dataset.crs) if dataset.crs else None,
                    "bounds": [
                        float(dataset.bounds.left),
                        float(dataset.bounds.bottom),
                        float(dataset.bounds.right),
                        float(dataset.bounds.top),
                    ],
                    "resolution": [
                        abs(float(dataset.res[0])),
                        abs(float(dataset.res[1])),
                    ],
                    "nodata": dataset.nodata,
                    "data_types": list(dataset.dtypes),
                })

                if dataset.width == 0 or dataset.height == 0:
                    result["issues"].append("Raster has no pixels.")

                if dataset.crs is None:
                    result["issues"].append("Coordinate reference system is missing.")

                if dataset.count == 0:
                    result["issues"].append("Raster contains no bands.")

        result["valid"] = len(result["issues"]) == 0
        return result

    except Exception as error:
        result["issues"].append(
            f"Could not read GIS file: {type(error).__name__}: {error}"
        )
        return result


def scan_gis_folder(folder_path: str) -> dict[str, Any]:
    """Inspect supported GIS files in a folder and its subfolders."""
    folder = Path(folder_path)

    if not folder.exists() or not folder.is_dir():
        return {
            "folder": str(folder),
            "files_found": 0,
            "valid_files": 0,
            "invalid_files": 0,
            "issues": ["Folder does not exist."],
            "files": [],
        }

    paths = sorted(
        path for path in folder.rglob("*")
        if path.is_file()
        and path.suffix.lower() in SUPPORTED_EXTENSIONS
        and not any(
            part.lower() in {".venv", "__pycache__", ".git"}
            for part in path.parts
        )
    )

    reports = [inspect_gis_file(str(path)) for path in paths]
    valid_count = sum(1 for report in reports if report["valid"])

    return {
        "folder": str(folder),
        "files_found": len(reports),
        "valid_files": valid_count,
        "invalid_files": len(reports) - valid_count,
        "issues": [],
        "files": reports,
    }
