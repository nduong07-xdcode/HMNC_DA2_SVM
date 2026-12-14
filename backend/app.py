import json
from math import isfinite
import os
from pathlib import Path
from random import sample
from time import perf_counter
from typing import Annotated, Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sklearn.datasets import load_breast_cancer

if __package__:
    from .csv_input import read_csv
else:
    from csv_input import read_csv

app = FastAPI(title="Breast Cancer SVM API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ["FRONTEND_URL"].rstrip("/")] if os.getenv("FRONTEND_URL") else [
        "http://127.0.0.1:5501",
        "http://localhost:5501",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

models_dir = Path(__file__).resolve().parent / "models"
models = joblib.load(models_dir / "breast_cancer_svm.joblib")
metadata = json.loads(
    (models_dir / "metadata.json").read_text(encoding="utf-8")
)

feature_names = metadata["feature_names"]
class_mapping = metadata["class_mapping"]
sample_data = load_breast_cancer(as_frame=True).data[feature_names]
max_csv_rows = 1000
max_csv_chars = 1024 * 1024

# Mỗi đặc trưng phải là số hữu hạn, không âm.
FeatureValue = Annotated[float, Field(strict=True, ge=0, allow_inf_nan=False)]


class ModelRequest(BaseModel):
    kernel: Literal["rbf", "linear", "poly"] = metadata["default_kernel"]


class PredictionRequest(ModelRequest):
    features: dict[str, FeatureValue]


class RandomRequest(ModelRequest):
    count: Annotated[int, Field(strict=True, ge=1, le=len(sample_data))]


class CSVRequest(ModelRequest):
    csv: Annotated[str, Field(min_length=1, max_length=max_csv_chars)]


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    errors = [
        {"loc": error["loc"], "msg": error["msg"]}
        for error in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": errors})


@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "breast-cancer-svm",
        "model_loaded": True,
    }


@app.get("/")
def overview():
    return {
        **health(),
        "message": "Backend DA2 SVM đang hoạt động.",
        "models": list(models),
        "default_kernel": metadata["default_kernel"],
        "feature_count": len(feature_names),
        "endpoints": {
            "GET": ["/health", "/metadata", "/sample", "/docs"],
            "POST": ["/predict", "/predict/random", "/predict/csv"],
        },
    }


@app.get("/metadata")
def get_metadata():
    return {
        **metadata, "max_random_rows": len(sample_data),
        "max_csv_rows": max_csv_rows, "max_csv_chars": max_csv_chars,
    }


def predict_rows(frame, kernel):
    started = perf_counter()
    model = models[kernel]
    try:
        predicted = model["estimator"].predict(frame)
        calibrator = model["calibrator"]
        probabilities = calibrator.predict_proba(frame)
    except ValueError as exc:
        raise HTTPException(422, "Giá trị đặc trưng vượt phạm vi xử lý của mô hình.") from exc
    class_indices = {label: index for index, label in enumerate(calibrator.classes_)}
    results = [
        {
            "predicted_class": int(label),
            "predicted_label": class_mapping[str(label)],
            "confidence": float(probability[class_indices[label]]),
        }
        for label, probability in zip(predicted, probabilities, strict=True)
    ]
    if any(not isfinite(result["confidence"]) for result in results):
        raise HTTPException(422, "Giá trị đặc trưng vượt phạm vi xử lý của mô hình.")
    return {
        "kernel": kernel,
        "duration_ms": round((perf_counter() - started) * 1000, 3),
        "results": results,
    }


@app.post("/predict")
def predict(payload: PredictionRequest):
    expected = set(feature_names)
    received = set(payload.features)
    missing = sorted(expected - received)
    extra = sorted(received - expected)

    if missing or extra:
        raise HTTPException(
            status_code=422,
            detail={"missing": missing, "extra": extra},
        )

    row = pd.DataFrame(
        [[payload.features[name] for name in feature_names]],
        columns=feature_names,
    )

    result = predict_rows(row, payload.kernel)
    return {"kernel": result["kernel"], "duration_ms": result["duration_ms"], **result["results"][0]}


@app.get("/sample")
def random_sample():
    return {"features": sample_data.iloc[sample(range(len(sample_data)), 1)[0]].to_dict()}


@app.post("/predict/random")
def predict_random(payload: RandomRequest):
    indices = sample(range(len(sample_data)), payload.count)
    return predict_rows(sample_data.iloc[indices], payload.kernel)


@app.post("/predict/csv")
def predict_csv(payload: CSVRequest):
    try:
        rows = read_csv(payload.csv, feature_names, max_csv_rows)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc

    frame = pd.DataFrame([values for _, values, _ in rows], columns=feature_names, dtype=float)
    result = predict_rows(frame, payload.kernel)
    for prediction, (line, _, expected_class) in zip(result["results"], rows, strict=True):
        prediction["source_row"] = line
        if expected_class is not None:
            prediction["actual_class"] = expected_class
            prediction["actual_label"] = class_mapping[str(expected_class)]
    return result
