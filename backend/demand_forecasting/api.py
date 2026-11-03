from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json

import pandas as pd
from fastapi import FastAPI, HTTPException, Query

# Paths
BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"

FORECAST_FILE = ARTIFACTS_DIR / "forecast_30_days.csv"
METRICS_FILE = ARTIFACTS_DIR / "model_metrics.json"
MODEL_FILE = ARTIFACTS_DIR / "store_item_lightgbm.joblib"

app = FastAPI(
    title="IntelliStock Demand Forecast API",
    version="1.0.0",
    description="LightGBM-based store-item demand forecasting."
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)
# Load generated forecasts and evaluation metadata
if not FORECAST_FILE.exists():
    raise FileNotFoundError(f"Forecast file not found: {FORECAST_FILE}")

if not METRICS_FILE.exists():
    raise FileNotFoundError(f"Metrics file not found: {METRICS_FILE}")

forecasts = pd.read_csv(FORECAST_FILE)
forecasts["date"] = pd.to_datetime(forecasts["date"])

metrics = json.loads(METRICS_FILE.read_text(encoding="utf-8"))


@app.get("/")
def root():
    return {
        "service": "IntelliStock Demand Forecast API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": metrics.get("model"),
        "forecast_records": len(forecasts),
        "model_file_exists": MODEL_FILE.exists()
    }


@app.get("/metrics")
def get_metrics():
    return {
        "model": metrics["model"],
        "dataset": metrics["dataset"],
        "validation": {
            "baseline": metrics["baseline_lag7"],
            "lightgbm": metrics["lightgbm"]
        },
        "validation_method": metrics["validation_method"],
        "training_data_start": metrics["training_data_start"],
        "training_data_end": metrics["training_data_end"],
        "forecast_horizon_days": metrics["forecast_horizon_days"],
        "note": metrics["note"]
    }


@app.get("/forecast")
def get_forecast(
    store_id: int = Query(1, ge=1, le=10),
    item_id: int = Query(1, ge=1, le=50),
    days: int = Query(7, ge=1, le=30)
):
    selected = forecasts[
        (forecasts["store"] == store_id) &
        (forecasts["item"] == item_id)
    ].sort_values("date").head(days)

    if selected.empty:
        raise HTTPException(
            status_code=404,
            detail="No forecast found for this store and item."
        )

    records = [
        {
            "date": row.date.date().isoformat(),
            "predicted_sales": round(float(row.predicted_sales), 2)
        }
        for row in selected.itertuples(index=False)
    ]

    total = sum(record["predicted_sales"] for record in records)

    return {
        "store_id": store_id,
        "item_id": item_id,
        "forecast_days": len(records),
        "predicted_total": round(total, 2),
        "average_daily_demand": round(total / len(records), 2),
        "forecast": records,
        "data_source": "Kaggle Store Item Demand Forecasting Challenge",
        "forecast_type": "Demonstration forecast"
    }
