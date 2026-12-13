import sys
from pathlib import Path

import pytest
from fastapi import HTTPException
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ml-service"))
from app.main import Experiment, algorithms, comparisons, vector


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


def test_paired_partitions_do_not_share_estimators_or_leak_test_indices():
    import numpy as np

    # Abstract indices only, no supplier observations or training.
    params = Experiment(user_id=1, config_id=1, both_ratios=True)
    plans = list(comparisons(params, np.arange(30) % 3))
    assert len({id(p[4]) for p in plans}) == 4
    for a, b, size in [(plans[0], plans[1], 21), (plans[2], plans[3], 24)]:
        assert len(a[1]) == size
        assert not set(a[1]) & set(a[2])
        assert np.array_equal(a[1], b[1]) and np.array_equal(a[2], b[2])
        assert set(a[1]) | set(a[2]) == set(range(30))
    with pytest.raises(HTTPException):
        list(comparisons(params, np.ones(30)))
