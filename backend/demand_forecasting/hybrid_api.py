
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json
import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from database import get_connection


BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS = BASE_DIR / "artifacts"

bundle = joblib.load(
    ARTIFACTS / "hybrid_lightgbm.joblib"
)

model = bundle["model"]
FEATURES = bundle["features"]

with open(
    ARTIFACTS / "hybrid_model_metrics.json",
    encoding="utf-8",
) as f:
    metrics = json.load(f)


app = FastAPI(
    title="IntelliStock Hybrid Forecasting API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "status": "running",
        "model": "Hybrid LightGBM",
        "sources": [
            "Kaggle historical dataset",
            "Live PostgreSQL transactions",
        ],
    }


@app.get("/metrics")
def get_metrics():
    return metrics


def load_live_data(product_id, warehouse_id):

    conn = get_connection()

    try:
        with conn.cursor() as cursor:

            cursor.execute("""
                SELECT
                    p.name,
                    p.sku,
                    (p.created_at AT TIME ZONE
                        'Asia/Kolkata')::date,
                    p.reorder_level,
                    w.name,
                    (w.created_at AT TIME ZONE
                        'Asia/Kolkata')::date
                FROM products p
                CROSS JOIN warehouses w
                WHERE p.id::text = %s
                  AND w.id::text = %s
            """, (product_id, warehouse_id))

            product = cursor.fetchone()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail="Product or warehouse not found",
                )

            cursor.execute("""
                SELECT COALESCE(SUM(quantity), 0)
                FROM inventory
                WHERE product_id::text = %s
                  AND warehouse_id::text = %s
            """, (product_id, warehouse_id))

            stock = float(cursor.fetchone()[0])

            cursor.execute("""
                SELECT
                    (created_at AT TIME ZONE
                        'Asia/Kolkata')::date,
                    SUM(quantity)::float
                FROM stock_transactions
                WHERE product_id::text = %s
                  AND from_warehouse_id::text = %s
                  AND transaction_type = 'ISSUE'
                GROUP BY 1
                ORDER BY 1
            """, (product_id, warehouse_id))

            rows = cursor.fetchall()

    finally:
        conn.close()

    return product, stock, rows


@app.get("/forecast")
def forecast(
    product_id: str,
    warehouse_id: str,
    days: int = Query(default=7, ge=1, le=30),
):

    product, stock, rows = load_live_data(
        product_id,
        warehouse_id,
    )

    (
        name,
        sku,
        product_created,
        reorder_level,
        warehouse_name,
        warehouse_created,
    ) = product

    reorder_level = float(reorder_level)

    today = pd.Timestamp(
        datetime.now(
            ZoneInfo("Asia/Kolkata")
        ).date()
    )

    last_complete_day = today - pd.Timedelta(days=1)

    start = pd.Timestamp(
        max(product_created, warehouse_created)
    )

    base_response = {
        "product_id": product_id,
        "warehouse_id": warehouse_id,
        "product_name": name,
        "sku": sku,
        "warehouse_name": warehouse_name,
        "current_stock": stock,
        "reorder_level": reorder_level,
        "days": days,
        "model": "Hybrid LightGBM",
    }

    history = pd.DataFrame(
        rows,
        columns=["date", "demand"],
    )

    if not history.empty:
        history["date"] = pd.to_datetime(
            history["date"]
        )

        history = history[
            (history["date"] >= start)
            & (history["date"] <= last_complete_day)
        ]

    if history.empty:
        return {
            **base_response,
            "status": "insufficient_data",
            "message": "No completed-day ISSUE history.",
            "total_predicted_demand": None,
            "suggested_reorder": None,
            "forecast": [],
            "history": [],
        }

    dates = pd.date_range(
        start=start,
        end=last_complete_day,
        freq="D",
    )

    daily = (
        history.set_index("date")["demand"]
        .reindex(dates, fill_value=0)
        .astype(float)
    )

    historical_output = [
        {
            "date": date.strftime("%Y-%m-%d"),
            "demand": float(value),
        }
        for date, value in daily.tail(30).items()
    ]

    if len(daily) < 28 or daily.tail(28).sum() == 0:
        return {
            **base_response,
            "status": "insufficient_data",
            "message": (
                "Requires 28 completed days of history "
                "and some recorded demand in that period."
            ),
            "total_predicted_demand": None,
            "suggested_reorder": None,
            "forecast": [],
            "history": historical_output,
        }

    values = daily.tolist()
    predictions = []

    for i in range(days):

        date = today + pd.Timedelta(days=i)

        scale = max(
            float(np.mean(values[-28:])),
            1.0,
        )

        features = {
            "day_of_week": date.dayofweek,
            "month": date.month,
            "day_of_year": date.dayofyear,
            "lag_1": values[-1] / scale,
            "lag_7": values[-7] / scale,
            "lag_14": values[-14] / scale,
            "lag_28": values[-28] / scale,
            "rolling_7": (
                np.mean(values[-7:]) / scale
            ),
            "rolling_28": (
                np.mean(values[-28:]) / scale
            ),
        }

        X = pd.DataFrame(
            [features],
            columns=FEATURES,
        )

        prediction = max(
            float(model.predict(X)[0]) * scale,
            0.0,
        )

        values.append(prediction)

        predictions.append({
            "date": date.strftime("%Y-%m-%d"),
            "predicted_demand": round(prediction, 2),
        })

    total = sum(
        row["predicted_demand"]
        for row in predictions
    )

    projected_stock = stock - total

    shortage = max(0, total - stock)

    suggested_reorder = int(
        np.ceil(
            max(0, total + reorder_level - stock)
        )
    )

    if projected_stock < 0:
        risk = "HIGH"
    elif projected_stock <= reorder_level:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    return {
        **base_response,
        "status": "success",
        "confidence": "unvalidated",
        "forecast_mode": "external_model_live_calibration",
        "history_days": len(daily),
        "observed_issue_days": int((daily > 0).sum()),
        "total_recorded_demand": float(daily.sum()),
        "average_historical_daily_demand": round(
            float(daily.mean()), 3
        ),
        "total_predicted_demand": round(total, 2),
        "average_daily_demand": round(total / days, 2),
        "projected_stock": round(projected_stock, 2),
        "projected_shortage": round(shortage, 2),
        "suggested_reorder": suggested_reorder,
        "stockout_risk": risk,
        "history": historical_output,
        "forecast": predictions,
        "warning": (
            "Experimental forecast. External model "
            "accuracy is not validated on warehouse data. "
            "Days without recorded issues are assumed "
            "to have zero recorded demand. Stockouts "
            "may hide unmet demand."
        ),
    }
