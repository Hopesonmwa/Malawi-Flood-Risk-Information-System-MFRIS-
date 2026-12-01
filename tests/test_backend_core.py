import unittest

from app.analysis.susceptibility import calculate_fsi
from app.analysis.raster_pipeline import calculate_raster_fsi
from app.main import app


class SusceptibilityTests(unittest.TestCase):
    def test_weighted_fsi_calculation(self):
        result = calculate_fsi(
            factor_scores={
                "elevation": 0.8,
                "slope": 0.6,
                "rainfall": 0.7,
            },
            factor_weights={
                "elevation": 0.4,
                "slope": 0.3,
                "rainfall": 0.3,
            },
        )
        self.assertAlmostEqual(result["fsi"], 0.71)
        self.assertEqual(result["classification"], "high")
        self.assertEqual(
            result["thresholds_status"],
            "provisional_unvalidated",
        )

    def test_invalid_score_rejected(self):
        with self.assertRaises(ValueError):
            calculate_fsi(
                {"elevation": 1.5},
                {"elevation": 1.0},
            )

    def test_weights_must_sum_to_one(self):
        with self.assertRaises(ValueError):
            calculate_fsi(
                {"elevation": 0.5, "slope": 0.5},
                {"elevation": 0.4, "slope": 0.4},
            )

    def test_empty_raster_inputs_rejected(self):
        with self.assertRaisesRegex(
            ValueError, "No environmental raster paths"
        ):
            calculate_raster_fsi({}, {})

    def test_factor_name_mismatch_rejected(self):
        with self.assertRaisesRegex(
            ValueError, "factor names and weight names"
        ):
            calculate_raster_fsi(
                {"elevation": "missing.tif"},
                {"slope": 1.0},
            )

    def test_processing_endpoint_registered(self):
        schema = app.openapi()
        path = "/api/assessments/{assessment_id}/process-preview"
        self.assertIn(path, schema["paths"])
        self.assertIn("post", schema["paths"][path])


if __name__ == "__main__":
    unittest.main(verbosity=2)
