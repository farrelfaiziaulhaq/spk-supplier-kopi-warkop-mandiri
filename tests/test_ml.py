import sys
from pathlib import Path

import pytest
from fastapi import HTTPException
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ml-service"))
from app.main import algorithms, vector


def test_same_seed_and_unfitted_scaler():
    models = algorithms(176)
    network = models["BPNN"]
    assert isinstance(network, Pipeline)
    assert isinstance(network["scale"], StandardScaler)
    assert not hasattr(network["scale"], "mean_")
    assert (
        network["classifier"].random_state
        == models["Decision Tree"].random_state
        == 176
    )


def test_dynamic_features_only():
    fields = [
        {
            "criterion_code": "C6",
            "min_value": 1,
            "max_value": 5,
            "input_mode": "Numeric",
        }
    ]
    assert vector(fields, "Arabika", {"C6": 1, "rank_position": 2, "vector_v": 0}) == [
        0,
        1,
    ]
    with pytest.raises(HTTPException):
        vector(fields, "Robusta", {})
