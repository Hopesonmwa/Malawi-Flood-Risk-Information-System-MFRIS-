from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.administrative_boundary import AdministrativeBoundary
from app.schemas.administrative_boundary import AdministrativeBoundaryRead
from app.services.boundary_import import validate_boundary_file


router = APIRouter(
    prefix="/api/boundaries",
    tags=["Administrative Boundaries"],
)


class BoundaryFileValidationRequest(BaseModel):
    file_path: str = Field(min_length=1, max_length=1000)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=list[AdministrativeBoundaryRead])
def list_boundaries(
    offset: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    if offset < 0:
        raise HTTPException(status_code=422, detail="offset cannot be negative")

    if not 1 <= limit <= 200:
        raise HTTPException(
            status_code=422,
            detail="limit must be between 1 and 200",
        )

    statement = (
        select(AdministrativeBoundary)
        .order_by(AdministrativeBoundary.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())


@router.get("/{boundary_id}", response_model=AdministrativeBoundaryRead)
def get_boundary(
    boundary_id: int,
    db: Session = Depends(get_db),
):
    boundary = db.get(AdministrativeBoundary, boundary_id)

    if boundary is None:
        raise HTTPException(
            status_code=404,
            detail="Administrative boundary not found",
        )

    return boundary


@router.post("/validate-file")
def validate_boundary_file_endpoint(
    request: BoundaryFileValidationRequest,
):
    result = validate_boundary_file(request.file_path)

    if not result.get("valid", False):
        return {
            "status": "validation_failed",
            "result": result,
        }

    return {
        "status": "validation_passed",
        "message": (
            "The file passed basic boundary validation. "
            "It has not been imported or verified as an official boundary."
        ),
        "result": result,
    }
