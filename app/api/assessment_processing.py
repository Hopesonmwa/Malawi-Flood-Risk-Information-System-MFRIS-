from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.services.raster_processing_service import process_assessment_preview

router = APIRouter(
    prefix="/api/assessments",
    tags=["Assessment Processing"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/{assessment_id}/process-preview")
def process_preview(
    assessment_id: int,
    db: Session = Depends(get_db),
):
    try:
        return process_assessment_preview(db, assessment_id)
    except ValueError as exc:
        message = str(exc)
        status_code = 404 if message == "Assessment not found." else 409
        raise HTTPException(status_code=status_code, detail=message) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Assessment preview failed. Check server logs for details.",
        ) from exc


from app.services.validated_assessment_processing import process_validated_assessment


@router.post("/{assessment_id}/process")
def process_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
):
    try:
        return process_validated_assessment(db, assessment_id)
    except ValueError as exc:
        db.rollback()
        message = str(exc)
        status_code = 404 if message == "Assessment not found." else 409
        raise HTTPException(status_code=status_code, detail=message) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Assessment processing failed. The transaction was rolled back.",
        ) from exc
