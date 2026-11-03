"""Train and evaluate IntelliStock's Store-Item demand forecasting model.

Run from the IntelliStock project root:
    python backend/demand_forecasting/train_model.py

Reads the Kaggle Store Item Demand Forecasting Challenge train.csv, performs a
chronological 90-day holdout evaluation, compares against a seasonal-naive
7-day baseline, saves the final LightGBM model, and creates a 30-day forecast.
"""
from __future__ import annotations

import json
from pathlib import Path
from datetime import timedelta

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

ROOT = Path(__file__).resolve().parents[2]
DATA_CANDIDATES = [
    ROOT / "backend/dataset/store_item_demand/train.csv/train.csv",
    ROOT / "backend/dataset/store_item_demand/train.csv",
    ROOT / "backend/datasets/store_item_demand/train.csv",
]
OUT = ROOT / "backend/demand_forecasting/artifacts"
HOLDOUT_DAYS = 90
FORECAST_DAYS = 30
GROUP = ["store", "item"]
FEATURES = [
    "store", "item", "dayofweek", "dayofmonth", "month", "dayofyear",
    "weekofyear", "year", "lag_7", "lag_14", "lag_28", "rolling_mean_7",
    "rolling_mean_28",
]


def find_data() -> Path:
    for candidate in DATA_CANDIDATES:
        if candidate.is_file():
            return candidate
    checked = "\n".join(str(p) for p in DATA_CANDIDATES)
    raise FileNotFoundError(
        "Could not find Kaggle train.csv. Expected one of:\n" + checked
    )


def add_features(frame: pd.DataFrame) -> pd.DataFrame:
    frame = frame.sort_values(GROUP + ["date"]).copy()
    grouped = frame.groupby(GROUP, observed=True)["sales"]
    for lag in (7, 14, 28):
        frame[f"lag_{lag}"] = grouped.shift(lag)
    frame["rolling_mean_7"] = frame.groupby(GROUP, observed=True)["sales"].transform(
        lambda s: s.shift(1).rolling(7, min_periods=7).mean()
    )
    frame["rolling_mean_28"] = frame.groupby(GROUP, observed=True)["sales"].transform(
        lambda s: s.shift(1).rolling(28, min_periods=28).mean()
    )
    frame["dayofweek"] = frame.date.dt.dayofweek
    frame["dayofmonth"] = frame.date.dt.day
    frame["month"] = frame.date.dt.month
    frame["dayofyear"] = frame.date.dt.dayofyear
    frame["weekofyear"] = frame.date.dt.isocalendar().week.astype("int16")
    frame["year"] = frame.date.dt.year
    frame["store"] = frame["store"].astype("category")
    frame["item"] = frame["item"].astype("category")
    return frame


def metrics(actual: np.ndarray, predicted: np.ndarray) -> dict:
    denominator = float(np.abs(actual).sum())
    return {
        "mae": round(float(mean_absolute_error(actual, predicted)), 4),
        "rmse": round(float(np.sqrt(mean_squared_error(actual, predicted))), 4),
        "wape_percent": round(float(np.abs(actual - predicted).sum() / denominator * 100), 3)
        if denominator else None,
    }


def main() -> None:
    data_path = find_data()
    OUT.mkdir(parents=True, exist_ok=True)
    print(f"Reading dataset: {data_path}", flush=True)
    raw = pd.read_csv(data_path, parse_dates=["date"])
    required = {"date", "store", "item", "sales"}
    if not required.issubset(raw.columns):
        raise ValueError(f"CSV must contain columns {sorted(required)}; found {list(raw.columns)}")
    raw = raw.dropna(subset=list(required)).copy()
    raw["store"] = raw["store"].astype("int16")
    raw["item"] = raw["item"].astype("int16")
    raw["sales"] = pd.to_numeric(raw["sales"], errors="raise").clip(lower=0)
    raw = raw.sort_values(GROUP + ["date"]).reset_index(drop=True)

    print(f"Rows: {len(raw):,} | stores: {raw.store.nunique()} | items: {raw.item.nunique()}", flush=True)
    featured = add_features(raw)
    supervised = featured.dropna(subset=FEATURES + ["sales"]).copy()
    max_date = raw.date.max()
    cutoff = max_date - pd.Timedelta(days=HOLDOUT_DAYS - 1)
    train = supervised[supervised.date < cutoff]
    valid = supervised[supervised.date >= cutoff]
    if train.empty or valid.empty:
        raise ValueError("Not enough history for the selected chronological holdout.")

    print(f"Training rows: {len(train):,} | validation rows: {len(valid):,} | cutoff: {cutoff.date()}", flush=True)
    # Seasonal-naive benchmark: repeat demand from the same weekday one week earlier.
    baseline = metrics(valid.sales.to_numpy(), valid.lag_7.to_numpy())

    model = LGBMRegressor(
        objective="regression_l1", n_estimators=500, learning_rate=0.04,
        num_leaves=31, max_depth=-1, min_child_samples=30,
        subsample=0.85, colsample_bytree=0.85, reg_lambda=1.0,
        random_state=42, n_jobs=-1, verbosity=-1,
    )
    print("Training LightGBM model...", flush=True)
    model.fit(
        train[FEATURES], train["sales"],
        categorical_feature=["store", "item"],
    )
    valid_pred = np.maximum(0, model.predict(valid[FEATURES]))
    model_metrics = metrics(valid.sales.to_numpy(), valid_pred)
    print("Seasonal-naive (lag 7):", json.dumps(baseline), flush=True)
    print("LightGBM:", json.dumps(model_metrics), flush=True)

    # Refit on all available history after the holdout evaluation.
    print("Refitting final model on all available history...", flush=True)
    final_model = LGBMRegressor(
        objective="regression_l1", n_estimators=500, learning_rate=0.04,
        num_leaves=31, max_depth=-1, min_child_samples=30,
        subsample=0.85, colsample_bytree=0.85, reg_lambda=1.0,
        random_state=42, n_jobs=-1, verbosity=-1,
    )
    final_model.fit(supervised[FEATURES], supervised["sales"], categorical_feature=["store", "item"])

    # Recursive 30-day forecasts: each prediction becomes history for the next day.
    histories = {
        (int(store), int(item)): group.sort_values("date").sales.astype(float).tolist()
        for (store, item), group in raw.groupby(GROUP, sort=True)
    }
    last_date = raw.date.max()
    forecast_rows = []
    store_categories = featured["store"].cat.categories
    item_categories = featured["item"].cat.categories
    for step in range(1, FORECAST_DAYS + 1):
        target_date = last_date + pd.Timedelta(days=step)
        batch = []
        keys = list(histories.keys())
        for store, item in keys:
            h = histories[(store, item)]
            if len(h) < 28:
                continue
            batch.append({
                "store": store, "item": item,
                "dayofweek": target_date.dayofweek, "dayofmonth": target_date.day,
                "month": target_date.month, "dayofyear": target_date.dayofyear,
                "weekofyear": int(target_date.isocalendar().week), "year": target_date.year,
                "lag_7": h[-7], "lag_14": h[-14], "lag_28": h[-28],
                "rolling_mean_7": float(np.mean(h[-7:])),
                "rolling_mean_28": float(np.mean(h[-28:])),
            })
        if not batch:
            continue
        x = pd.DataFrame(batch)
        x["store"] = pd.Categorical(x.store, categories=store_categories)
        x["item"] = pd.Categorical(x.item, categories=item_categories)
        preds = np.maximum(0, final_model.predict(x[FEATURES]))
        for row, pred in zip(batch, preds):
            store, item = int(row["store"]), int(row["item"])
            value = float(pred)
            histories[(store, item)].append(value)
            forecast_rows.append({
                "date": target_date.date().isoformat(), "store": store,
                "item": item, "predicted_sales": round(value, 2),
            })

    model_path = OUT / "store_item_lightgbm.joblib"
    joblib.dump(final_model, model_path)
    forecast_path = OUT / "forecast_30_days.csv"
    pd.DataFrame(forecast_rows).to_csv(forecast_path, index=False)
    metadata = {
        "model": "LightGBMRegressor",
        "dataset": "Kaggle Store Item Demand Forecasting Challenge",
        "training_data_start": raw.date.min().date().isoformat(),
        "training_data_end": max_date.date().isoformat(),
        "holdout_days": HOLDOUT_DAYS,
        "forecast_horizon_days": FORECAST_DAYS,
        "features": FEATURES,
        "validation_method": "chronological 90-day holdout; one-step-ahead features use observed prior sales",
        "baseline_lag7": baseline,
        "lightgbm": model_metrics,
        "rows_used_for_final_fit": int(len(supervised)),
        "series_count": int(raw.groupby(GROUP).ngroups),
        "note": "Validation metrics are historical benchmark results, not a guarantee of future accuracy. Dataset is external retail data, not IntelliStock transaction history.",
    }
    (OUT / "model_metrics.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Saved model: {model_path}", flush=True)
    print(f"Saved forecast: {forecast_path} ({len(forecast_rows):,} rows)", flush=True)
    print(f"Saved metrics: {OUT / 'model_metrics.json'}", flush=True)


if __name__ == "__main__":
    main()
