from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.analysis.susceptibility import calculate_fsi

router = APIRouter(
    prefix="/api/susceptibility",
    tags=["Susceptibility"]
)


class SusceptibilityPreviewRequest(BaseModel):
    factor_scores: dict[str, float] = Field(
        min_length=1,
        description="Normalized factor scores between 0 and 1"
    )
    factor_weights: dict[str, float] = Field(
        min_length=1,
        description="Factor weights that must sum to 1"
    )


@router.post("/calculate-preview")
def calculate_susceptibility_preview(
    request: SusceptibilityPreviewRequest
):
    """
    Calculate a weighted flood susceptibility index without
    saving results to the database.
    """
    try:
        return calculate_fsi(
            factor_scores=request.factor_scores,
            factor_weights=request.factor_weights
        )
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        ) from error
