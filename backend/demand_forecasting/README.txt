
INTELLISTOCK - HYBRID DEMAND FORECASTING
======================================

ALGORITHM
LightGBM Gradient Boosting Regression

DATA SOURCES
1. Kaggle Store Item Demand Forecasting dataset
2. Live PostgreSQL ISSUE transactions
3. Current warehouse inventory balances

MODEL FEATURES
- Day of week
- Month
- Day of year
- Lag 1
- Lag 7
- Lag 14
- Lag 28
- Rolling mean 7
- Rolling mean 28

MODEL PERFORMANCE
Historical records: 913000
Training records: 884000
Testing records: 15000

MAE: 5.3716
RMSE: 6.9655
WAPE: 11.9955%
Baseline WAPE: 21.3923%
Relative WAPE reduction: 43.92%

Evaluation:
Chronological rolling one-day-ahead holdout
on the external historical dataset.

TRAINING DATASET
backend/dataset/store_item_demand/train.csv/train.csv

INSTALL DEPENDENCIES
python -m pip install -r backend/demand_forecasting/requirements.txt

RETRAIN MODEL
python backend/demand_forecasting/train_hybrid_model.py

MODEL ARTIFACTS
artifacts/hybrid_lightgbm.joblib
artifacts/hybrid_model_metrics.json
artifacts/hybrid_business_history.csv (private local data)

APPLICATION STARTUP
npm run dev

The hybrid forecasting API starts automatically on port 8003.

API ENDPOINTS
GET /
GET /metrics
GET /forecast

FORECAST PARAMETERS
product_id
warehouse_id
days (1-30)

LIMITATIONS
The model learns from external historical data.
Live PostgreSQL transactions provide warehouse-specific
history during inference.

Warehouse forecasting accuracy is not yet validated.
Insufficient demand history prevents forecast generation.

Missing ISSUE days represent zero recorded issues,
not necessarily zero actual customer demand.

Reorder recommendations exclude supplier lead times
and incoming purchase orders.

PRIVACY
Do not commit database credentials or private
warehouse transaction records to GitHub.
