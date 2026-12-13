import json
import os
from pathlib import Path
from typing import Annotated

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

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
model = joblib.load(models_dir / "breast_cancer_svm.joblib")
metadata = json.loads(
    (models_dir / "metadata.json").read_text(encoding="utf-8")
)

feature_names = metadata["feature_names"]
class_mapping = metadata["class_mapping"]

# Mỗi đặc trưng phải là số hữu hạn, không âm.
FeatureValue = Annotated[float, Field(strict=True, ge=0, allow_inf_nan=False)]


class PredictionRequest(BaseModel):
    features: dict[str, FeatureValue]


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


@app.get("/metadata")
def get_metadata():
    return metadata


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

    predicted_class = int(model.predict(row)[0])
    return {
        "predicted_class": predicted_class,
        "predicted_label": class_mapping[str(predicted_class)],
    }
