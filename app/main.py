from fastapi import FastAPI, HTTPException
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.database import test_database_connection


app = FastAPI(
    title=settings.project_name,
    version=settings.api_version,
    description=(
        "GIS-based flood susceptibility and exposure "
        "assessment for Likoma and Chizumulu Islands, Malawi."
    ),
    docs_url="/docs",
    redoc_url="/redoc"
)


@app.get("/", tags=["System"])
def root():
    return {
        "system": settings.project_name,
        "version": settings.api_version,
        "geographic_coverage": [
            "Likoma Island",
            "Chizumulu Island"
        ],
        "status": "operational",
        "documentation": "/docs"
    }


@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "message": "Likoma Flood Risk API is running"
    }


@app.get("/health/database", tags=["System"])
def database_health():
    try:
        database_info = test_database_connection()

        return {
            "status": "connected",
            "database": database_info["database_name"],
            "postgresql": database_info["database_version"].split(",")[0],
            "postgis": database_info["postgis_version"]
        }

    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check database configuration."
        ) from error


from app.api.environmental_layers import router as environmental_layers_router
app.include_router(environmental_layers_router)


from app.api.assessments import router as assessments_router
app.include_router(assessments_router)


from app.api.data_validation import router as data_validation_router
app.include_router(data_validation_router)

from app.api.susceptibility import router as susceptibility_router
app.include_router(susceptibility_router)

from app.api.data_sources import router as data_sources_router
app.include_router(data_sources_router)

from app.api.administrative_boundaries import router as administrative_boundaries_router
app.include_router(administrative_boundaries_router)

from app.api.boundary_imports import router as boundary_imports_router
app.include_router(boundary_imports_router)

from app.api.exposure_assets import router as exposure_assets_router
app.include_router(exposure_assets_router)


from app.api.assessment_readiness import router as assessment_readiness_router
app.include_router(assessment_readiness_router)


from app.api.assessment_processing import router as assessment_processing_router

app.include_router(assessment_processing_router)
