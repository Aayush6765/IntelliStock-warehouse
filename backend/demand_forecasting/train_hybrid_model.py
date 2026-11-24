
from pathlib import Path
from datetime import datetime, timezone
import json
import joblib
import numpy as np
import pandas as pd

from lightgbm import LGBMRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error
from database import get_connection


BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parents[1]

DATASET = (
    ROOT_DIR
    / "backend/dataset/store_item_demand/train.csv/train.csv"
)

ARTIFACTS = BASE_DIR / "artifacts"
ARTIFACTS.mkdir(exist_ok=True)

FEATURES = [
    "day_of_week",
    "month",
    "day_of_year",
    "lag_1",
    "lag_7",
    "lag_14",
    "lag_28",
    "rolling_7",
    "rolling_28",
]


def load_external_data():
    print("Loading historical Kaggle dataset...", flush=True)

    df = pd.read_csv(DATASET, parse_dates=["date"])

    df = df.sort_values(
        ["store", "item", "date"]
    ).reset_index(drop=True)

    print("Historical records:", len(df), flush=True)

    return df


def create_features(df):
    df = df.copy()

    group = df.groupby(["store", "item"])["sales"]

    # Use only previous observations for normalization.
    df["scale"] = group.transform(
        lambda s: s.shift(1).rolling(28).mean()
    ).clip(lower=1)

    df["target"] = df["sales"] / df["scale"]

    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month
    df["day_of_year"] = df["date"].dt.dayofyear

    for lag in [1, 7, 14, 28]:
        df[f"lag_{lag}"] = (
            group.shift(lag) / df["scale"]
        )

    for window in [7, 28]:
        df[f"rolling_{window}"] = (
            group.transform(
                lambda s: s.shift(1).rolling(window).mean()
            ) / df["scale"]
        )

    return df.dropna(
        subset=FEATURES + ["target"]
    ).copy()


def load_business_data():
    print("Loading PostgreSQL demand history...", flush=True)

    conn = get_connection()

    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT
                    product_id::text,
                    from_warehouse_id::text,
                    (created_at AT TIME ZONE
                        'Asia/Kolkata')::date AS demand_date,
                    SUM(quantity)::float AS demand
                FROM stock_transactions
                WHERE transaction_type = 'ISSUE'
                  AND from_warehouse_id IS NOT NULL
                GROUP BY 1, 2, 3
                ORDER BY 1, 2, 3
            """)

            rows = cursor.fetchall()

    finally:
        conn.close()

    return pd.DataFrame(
        rows,
        columns=[
            "product_id",
            "warehouse_id",
            "date",
            "demand",
        ],
    )


def train():
    raw = load_external_data()

    print("Creating features...", flush=True)

    df = create_features(raw)

    # Chronological 30-day holdout.
    cutoff = df["date"].max() - pd.Timedelta(days=29)

    train_df = df[df["date"] < cutoff]
    test_df = df[df["date"] >= cutoff]

    print("Training records:", len(train_df), flush=True)
    print("Testing records:", len(test_df), flush=True)

    model = LGBMRegressor(
        n_estimators=300,
        learning_rate=0.05,
        num_leaves=31,
        random_state=42,
        n_jobs=-1,
        verbosity=-1,
    )

    print("Training LightGBM...", flush=True)

    model.fit(
        train_df[FEATURES],
        train_df["target"],
    )

    predicted = model.predict(test_df[FEATURES])

    predicted = np.maximum(
        predicted * test_df["scale"].to_numpy(),
        0,
    )

    actual = test_df["sales"].to_numpy()

    mae = mean_absolute_error(actual, predicted)

    rmse = np.sqrt(
        mean_squared_error(actual, predicted)
    )

    wape = (
        np.abs(actual - predicted).sum()
        / actual.sum()
        * 100
    )

    baseline = (
        test_df["lag_7"] * test_df["scale"]
    ).to_numpy()

    baseline_wape = (
        np.abs(actual - baseline).sum()
        / actual.sum()
        * 100
    )

    print("Loading actual business records...", flush=True)

    business = load_business_data()

    calibration = []

    for (product_id, warehouse_id), group in business.groupby(
        ["product_id", "warehouse_id"]
    ):
        calibration.append({
            "product_id": product_id,
            "warehouse_id": warehouse_id,
            "total_demand": float(group["demand"].sum()),
            "observed_issue_days": int(len(group)),
            "first_issue": str(group["date"].min()),
            "last_issue": str(group["date"].max()),
            "mean_issue_day_demand": float(
                group["demand"].mean()
            ),
            "data_status": (
                "limited_history"
                if len(group) < 28
                else "history_available"
            ),
        })

    metrics = {
        "model": "LightGBM",
        "approach": "External learning with business calibration",
        "historical_records": int(len(raw)),
        "training_records": int(len(train_df)),
        "testing_records": int(len(test_df)),
        "mae": float(mae),
        "rmse": float(rmse),
        "wape": float(wape),
        "baseline_wape": float(baseline_wape),
        "evaluation_source": "Kaggle historical dataset",
        "evaluation_type": "Rolling one-day-ahead holdout",
        "business_accuracy_validated": False,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    # Refit on all external history after evaluation.
    print("Refitting final model...", flush=True)

    model.fit(df[FEATURES], df["target"])

    joblib.dump(
        {
            "model": model,
            "features": FEATURES,
        },
        ARTIFACTS / "hybrid_lightgbm.joblib",
    )

    business.to_csv(
        ARTIFACTS / "hybrid_business_history.csv",
        index=False,
    )

    with open(
        ARTIFACTS / "hybrid_model_metrics.json",
        "w",
        encoding="utf-8",
    ) as f:
        json.dump(metrics, f, indent=4)

    print("\nMODEL TRAINING COMPLETED")
    print(json.dumps(metrics, indent=4))

    print("\nBusiness calibration:")
    print(json.dumps(calibration, indent=4))

    print("\nAll hybrid artifacts saved successfully!")


if __name__ == "__main__":
    train()
