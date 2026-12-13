import json
import math
import os
import secrets
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Literal

import pymysql
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT.parent / ".env")
ART = ROOT / "artifacts"
CLASSES = ["Layak", "Dipertimbangkan", "Tidak Layak"]


def authorize(x_service_key: str = Header(default="")):
    expected = os.getenv("ML_SERVICE_KEY", "")
    if len(expected) < 32 or not secrets.compare_digest(expected, x_service_key):
        raise HTTPException(403, "Akses layanan ditolak.")


app = FastAPI(title="Warkop Mandiri", docs_url=None, redoc_url=None, openapi_url=None)
private = [Depends(authorize)]


class Experiment(BaseModel):
    user_id: int
    config_id: int
    random_state: int = Field(default=176, ge=0, le=4294967295)
    train_percent: Literal[70, 80] = 70
    both_ratios: bool = False


class Offer(BaseModel):
    model_id: int
    coffee_type: Literal["Arabika", "Robusta"]
    values: dict[str, float]


@contextmanager
def database():
    with pymysql.connect(
        host=os.environ["MYSQL_HOST"],
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ["MYSQL_DATABASE"],
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    ) as conn:
        with conn.cursor() as cur:
            yield cur
        conn.commit()


def ensure(ok, message):
    if not ok:
        raise HTTPException(422, message)


def active(cur):
    cur.execute(
        "SELECT model_id,model_path,algorithm_name,feature_schema FROM ml_models WHERE is_active=1 LIMIT 1"
    )
    return cur.fetchone()


@app.get("/api/ml/health")
def health():
    with database() as cur:
        model = active(cur)
        return {
            "status": "ok",
            "active_model": model["algorithm_name"] if model else None,
        }


def schema(cur):
    cur.execute(
        "SELECT criterion_id,criterion_code,criterion_name,unit,input_mode,min_value,max_value FROM criteria WHERE is_active=1 ORDER BY criterion_id"
    )
    fields = cur.fetchall()
    cur.execute(
        "SELECT criterion_id,scale_value,scale_label FROM rating_scales WHERE is_active=1 ORDER BY scale_value"
    )
    scales = cur.fetchall()
    for f in fields:
        f["scales"] = [s for s in scales if s["criterion_id"] == f["criterion_id"]]
    return json.loads(json.dumps(fields, default=float))


def vector(fields, coffee, values):
    ensure(coffee in ("Arabika", "Robusta"), "Jenis kopi tidak valid.")
    features = [int(coffee == "Robusta")]
    for f in fields:
        code = f["criterion_code"]
        v = values.get(code)
        ensure(
            v is not None
            and math.isfinite(v)
            and v > 0
            and v >= f["min_value"]
            and (not f["max_value"] or v <= f["max_value"])
            and (code != "C3" or v >= 0.5),
            f"{code}: nilai tidak valid.",
        )
        if f["input_mode"] == "Scale":
            ensure(
                any(v == s["scale_value"] for s in f["scales"]),
                f"{code}: skala tidak tersedia.",
            )
        features.append(v)
    return features


def dataset(cur, params, training):
    cur.execute(
        "SELECT role_name FROM users JOIN roles USING(role_id) WHERE user_id=%s AND is_active=1",
        (params.user_id,),
    )
    actor = cur.fetchone()
    ensure(
        actor
        and (
            actor["role_name"] == "Admin"
            or (not training and actor["role_name"] == "Pimpinan")
        ),
        "Akses ditolak.",
    )
    cur.execute(
        "SELECT config_id FROM weight_configs WHERE is_active=1 AND config_id=%s FOR UPDATE",
        (params.config_id,),
    )
    ensure(cur.fetchone(), "Konfigurasi sudah berubah.")
    cur.execute(
        """SELECT w.assessment_id,w.coffee_type_scope,w.eligibility_label,e.manual_label,
    JSON_OBJECTAGG(c.criterion_code,d.numeric_value) AS scores
    FROM wp_results w JOIN assessment_details d ON w.assessment_id=d.assessment_id
    JOIN criteria c ON c.criterion_id=d.criterion_id AND c.is_active=1
    LEFT JOIN expert_validations e ON w.assessment_id=e.assessment_id
    WHERE w.config_id=%s GROUP BY w.assessment_id,w.coffee_type_scope,w.eligibility_label,e.manual_label ORDER BY w.assessment_id""",
        (params.config_id,),
    )
    rows = cur.fetchall()
    ensure(len(rows) >= 60, "Diperlukan minimal 60 hasil WP dari penawaran nyata.")
    ensure(
        sum(bool(r["manual_label"]) for r in rows) >= 10,
        "Catat minimal 10 keputusan pemilik pada penilaian yang digunakan WP.",
    )
    fields = schema(cur)
    ensure(fields, "Kriteria aktif belum tersedia.")
    # Tunda pustaka numerik sampai dataset memenuhi syarat, terutama saat live coding.
    import numpy as np

    x = np.array(
        [vector(fields, r["coffee_type_scope"], json.loads(r["scores"])) for r in rows],
        dtype=float,
    )
    return fields, rows, x


def compare(cur, model, rows, x, experiment):
    positions = [i for i, r in enumerate(rows) if r["manual_label"]]
    pred = model.predict(x[positions])
    details = [
        {
            "assessment_id": rows[i]["assessment_id"],
            "actual": rows[i]["manual_label"],
            "predicted": str(p),
        }
        for i, p in zip(positions, pred, strict=True)
    ]
    agreement = sum(r["actual"] == r["predicted"] for r in details) / len(details)
    cur.execute(
        "UPDATE ml_experiments SET expert_agreement_rate=%s, expert_comparison_json=%s WHERE experiment_id=%s",
        (agreement, json.dumps(details), experiment),
    )


def algorithms(seed):
    from sklearn.neural_network import MLPClassifier
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.tree import DecisionTreeClassifier

    return {
        "Decision Tree": DecisionTreeClassifier(random_state=seed),
        "BPNN": Pipeline(
            [
                ("scale", StandardScaler()),
                (
                    "classifier",
                    MLPClassifier(
                        hidden_layer_sizes=(12,), max_iter=1500, random_state=seed
                    ),
                ),
            ]
        ),
    }


@app.get("/api/ml/readiness", dependencies=private)
def readiness():
    """Read only: inspect the actual estimators and current WP population before fitting."""
    with database() as cur:
        cur.execute("SELECT config_id FROM weight_configs WHERE is_active=1")
        config = cur.fetchone()["config_id"]
        fields = schema(cur)
        cur.execute(
            """SELECT eligibility_label, COUNT(*) AS n, COUNT(v.assessment_id) AS expert
            FROM wp_results w LEFT JOIN expert_validations v USING(assessment_id)
            WHERE w.config_id=%s GROUP BY eligibility_label""",
            (config,),
        )
        groups = cur.fetchall()
    models = algorithms(176)
    network = models["BPNN"]
    return {
        "config_id": config,
        "columns": ["coffee_type", *[f["criterion_code"] for f in fields]],
        "classes": {g["eligibility_label"]: g["n"] for g in groups},
        "expert": sum(g["expert"] for g in groups),
        "algorithms": {
            "Decision Tree": type(models["Decision Tree"]).__name__,
            "BPNN": " → ".join(type(step).__name__ for _, step in network.steps),
        },
    }


def comparisons(params, y):
    """One partition per ratio, shared by both estimators. Never reuse a fitted pipeline."""
    import numpy as np
    from sklearn.model_selection import train_test_split

    _, counts = np.unique(y, return_counts=True)
    ensure(len(counts) > 1, "Hasil WP hanya satu kelas. Periksa ambang label.")
    for percent in (70, 80) if params.both_ratios else (params.train_percent,):
        tr, te = train_test_split(
            np.arange(len(y)),
            test_size=(100 - percent) / 100,
            random_state=params.random_state,
            stratify=y if counts.min() >= 2 else None,
        )
        ensure(
            len(np.unique(y[tr])) >= 2,
            "Data latih hanya satu kelas. Periksa pembagian.",
        )
        for name, model in algorithms(params.random_state).items():
            yield percent / 100, tr, te, name, model


def audit(cur, params, action):
    cur.execute(
        "INSERT INTO audit_logs(user_id,action,entity_name,entity_id) VALUES(%s,%s,'weight_configs',%s)",
        (params.user_id, action, str(params.config_id)),
    )


@app.post("/api/ml/train", dependencies=private)
def train(params: Experiment):
    files = []
    try:
        with database() as cur:
            fields, rows, x = dataset(cur, params, True)
            import joblib
            import numpy as np
            from sklearn.metrics import classification_report, confusion_matrix

            columns = ["coffee_type", *[c["criterion_code"] for c in fields]]
            y = np.array([r["eligibility_label"] for r in rows])
            ART.mkdir(exist_ok=True)
            for ratio, tr, te, name, model in comparisons(params, y):
                model.fit(x[tr], y[tr])
                pred = model.predict(x[te])
                report = classification_report(
                    y[te], pred, labels=CLASSES, output_dict=True, zero_division=0
                )
                macro = report["macro avg"]
                matrix = confusion_matrix(y[te], pred, labels=CLASSES).tolist()
                cur.execute(
                    """INSERT INTO ml_experiments(config_id,algorithm_name,random_state,train_ratio,test_ratio,dataset_size,dataset_version,feature_columns,accuracy,precision_score,recall_score,f1_score,per_class_metrics,confusion_matrix,executed_by)
                VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                    (
                        params.config_id,
                        name,
                        params.random_state,
                        ratio,
                        1 - ratio,
                        len(rows),
                        f"wp-{params.config_id}",
                        json.dumps(columns),
                        float(np.mean(y[te] == pred)),
                        macro["precision"],
                        macro["recall"],
                        macro["f1-score"],
                        json.dumps(report),
                        json.dumps(matrix),
                        params.user_id,
                    ),
                )
                eid = cur.lastrowid
                compare(cur, model, rows, x, eid)
                filename = uuid.uuid4().hex + ".joblib"
                files.append(ART / filename)
                joblib.dump(model, files[-1])
                cur.execute(
                    "INSERT INTO ml_models(experiment_id,model_name,algorithm_name,model_path,version,feature_schema) VALUES(%s,%s,%s,%s,%s,%s)",
                    (eid, name, name, filename, str(eid), json.dumps(fields)),
                )
            audit(cur, params, "train")
    except Exception:
        for path in files:
            path.unlink(missing_ok=True)
        raise
    return {
        "message": f"{len(files)} model dilatih dan dibandingkan dengan keputusan pemilik."
    }


def load(row):
    import joblib

    path = (ART / row["model_path"]).resolve()
    ensure(
        path.parent == ART.resolve() and path.is_file(), "Berkas model tidak tersedia."
    )
    return joblib.load(path)


@app.post("/api/ml/evaluate-expert", dependencies=private)
def evaluate(params: Experiment):
    with database() as cur:
        _, rows, x = dataset(cur, params, False)
        cur.execute(
            "SELECT experiment_id,model_path FROM ml_models JOIN ml_experiments USING(experiment_id) WHERE config_id=%s",
            (params.config_id,),
        )
        models = cur.fetchall()
        ensure(models, "Belum ada model terlatih.")
        for m in models:
            compare(cur, load(m), rows, x, m["experiment_id"])
        audit(cur, params, "evaluate-expert")
    return {"message": "Evaluasi narasumber diperbarui."}


@app.post("/api/ml/predict", dependencies=private)
def predict(offer: Offer):
    with database() as cur:
        m = active(cur)
        ensure(
            m and m["model_id"] == offer.model_id,
            "Model tidak aktif. Muat ulang halaman.",
        )
        fields = json.loads(m["feature_schema"])
        ensure(
            set(offer.values) == {f["criterion_code"] for f in fields},
            "Kolom tidak cocok dengan model.",
        )
        x = vector(fields, offer.coffee_type, offer.values)
        return {"label": str(load(m).predict([x])[0]), "model": m["algorithm_name"]}
