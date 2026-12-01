from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.assessment_run import AssessmentRun
from app.models.administrative_boundary import AdministrativeBoundary
from app.schemas.assessment_run import AssessmentCreate, AssessmentRead


router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=list[AssessmentRead])
def list_assessments(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    boundary_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    query = db.query(AssessmentRun)

    if boundary_id is not None:
        query = query.filter(AssessmentRun.boundary_id == boundary_id)

    return (
        query.order_by(AssessmentRun.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{assessment_id}", response_model=AssessmentRead)
def get_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
):
    assessment = db.get(AssessmentRun, assessment_id)
    if assessment is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return assessment


@router.post("", response_model=AssessmentRead, status_code=201)
def create_assessment(
    payload: AssessmentCreate,
    db: Session = Depends(get_db),
):
    boundary = db.get(AdministrativeBoundary, payload.boundary_id)
    if boundary is None:
        raise HTTPException(
            status_code=404,
            detail="Administrative boundary not found",
        )

    if not payload.assessment_name.strip():
        raise HTTPException(
            status_code=422,
            detail="assessment_name must not be blank",
        )

    assessment = AssessmentRun(
        boundary_id=payload.boundary_id,
        assessment_name=payload.assessment_name.strip(),
        hazard_type=payload.hazard_type,
        model_version=payload.model_version.strip(),
        assessment_status="pending",
        model_weights=payload.model_weights,
        methodology=payload.methodology,
        limitations=payload.limitations,
    )

    try:
        db.add(assessment)
        db.commit()
        db.refresh(assessment)
        return assessment
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while creating assessment",
        ) from error
