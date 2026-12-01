from math import isclose, isfinite
from typing import Mapping, Any


CLASSIFICATION_THRESHOLDS = (
    (0.20, "very_low"),
    (0.40, "low"),
    (0.60, "moderate"),
    (0.80, "high"),
    (1.00, "very_high"),
)


def calculate_fsi(
    factor_scores: Mapping[str, float],
    factor_weights: Mapping[str, float],
) -> dict[str, Any]:
    """
    Calculate a weighted Flood Susceptibility Index.

    Scores must be standardized to [0, 1].
    Weights must be non-negative and sum to 1.
    Scores and weights must contain exactly the same factor names.

    This function calculates a score only. It does not establish
    flood probability, water depth, or validated local risk.
    """
    if not factor_scores:
        raise ValueError("At least one factor score is required.")

    if set(factor_scores) != set(factor_weights):
        raise ValueError(
            "Factor scores and factor weights must have identical factor names."
        )

    clean_scores = {}
    clean_weights = {}

    for name, value in factor_scores.items():
        if not isinstance(name, str) or not name.strip():
            raise ValueError("Factor names must be non-empty strings.")

        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"Score for '{name}' must be numeric.")

        value = float(value)
        if not isfinite(value) or not 0.0 <= value <= 1.0:
            raise ValueError(f"Score for '{name}' must be finite and between 0 and 1.")

        clean_scores[name] = value

    for name, value in factor_weights.items():
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"Weight for '{name}' must be numeric.")

        value = float(value)
        if not isfinite(value) or value < 0.0 or value > 1.0:
            raise ValueError(f"Weight for '{name}' must be finite and between 0 and 1.")

        clean_weights[name] = value

    total_weight = sum(clean_weights.values())
    if not isclose(total_weight, 1.0, rel_tol=0.0, abs_tol=1e-8):
        raise ValueError(
            f"Factor weights must sum to 1.0; received {total_weight:.8f}."
        )

    weighted_contributions = {
        name: clean_scores[name] * clean_weights[name]
        for name in clean_scores
    }
    fsi = sum(weighted_contributions.values())

    if not isfinite(fsi) or not 0.0 <= fsi <= 1.0:
        raise ValueError("Calculated FSI is outside the expected range.")

    for upper_bound, classification in CLASSIFICATION_THRESHOLDS:
        if fsi <= upper_bound:
            flood_class = classification
            break
    else:
        raise ValueError("Could not classify calculated FSI.")

    return {
        "fsi": fsi,
        "classification": flood_class,
        "weighted_contributions": weighted_contributions,
        "total_weight": total_weight,
        "method": "weighted_linear_overlay",
        "thresholds_status": "provisional_unvalidated",
        "limitations": [
            "This is a susceptibility index, not a flood probability.",
            "Classification thresholds require documented calibration and validation.",
            "Results depend on the quality, resolution, date, and suitability of input data.",
        ],
    }
