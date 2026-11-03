IntelliStock demand forecasting starter

Copy train_model.py to:
  IntelliStock-Warehouse/backend/demand_forecasting/train_model.py

The script automatically finds the Kaggle CSV in the current project layout:
  backend/dataset/store_item_demand/train.csv/train.csv

Run from the IntelliStock project root:
  python backend/demand_forecasting/train_model.py

Outputs are written to:
  backend/demand_forecasting/artifacts/

The script evaluates a seasonal-naive lag-7 baseline against LightGBM using a
chronological 90-day holdout, then trains a final model and recursively creates
30-day forecasts for all 500 store-item series. Kaggle forecasts must remain
labelled as external demonstration data, not actual IntelliStock stock movements.
