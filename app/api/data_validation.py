from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from app.services.gis_validation import inspect_gis_file, scan_gis_folder


router = APIRouter(
    prefix="/api/data-validation",
    tags=["GIS Data Validation"],
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_ROOT = (PROJECT_ROOT / "data").resolve()


@router.get("/scan")
def scan_raw_data():
    """Inspect GIS files in the raw data folder without modifying them."""
    return scan_gis_folder(str(DATA_ROOT / "raw"))


@router.get("/file")
def inspect_data_file(
    relative_path: str = Query(min_length=1, max_length=500),
):
    """Inspect one existing GIS file located inside the data folder."""
    candidate = (DATA_ROOT / relative_path).resolve()

    try:
        candidate.relative_to(DATA_ROOT)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="File must be located inside the project data folder.",
        )

    if not candidate.is_file():
        raise HTTPException(status_code=404, detail="Data file not found.")

    report = inspect_gis_file(str(candidate))

    if report["file_type"] not in {
        ".shp", ".gpkg", ".geojson", ".json", ".gml", ".tif", ".tiff"
    }:
        raise HTTPException(status_code=422, detail="Unsupported GIS file format.")

    return report
