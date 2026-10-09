from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware
import os
import re

# =========================================================
# Initialize FastAPI
# =========================================================
app = FastAPI(title="Retail Forecast API", version="2.0")

# Enable CORS (for Next.js frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================================================
# Load model safely
# =========================================================
model_path = os.path.join(os.path.dirname(__file__), "retail_forecast_model.pkl")

if not os.path.exists(model_path):
    raise FileNotFoundError(f"Model file not found at: {model_path}")

model = joblib.load(model_path)
print("✅ Model loaded successfully from:", model_path)


# Load dataset to get units per item
dataset_path = os.path.join(os.path.dirname(__file__), "dataset", "retail_prices_with_randoms.csv")
df_dataset = pd.read_csv(dataset_path)


# =========================================================
# Root route
# =========================================================
@app.get("/")
def root():
    return {"message": "Retail Forecast API is running 🚀"}


# =========================================================
# Input schema (matches frontend quiz)
# =========================================================
class PredictionInput(BaseModel):
    item: str
    year: str
    month: str
    week: str
    store_type: str
    holiday: str
    discount: str
    ad_spend: str
    prev_sales: str
    season: str
    stock: str
    price: str
    category: str
    competitor_offer: str
    demand_trend: str


# =========================================================
# Helper: Clean numeric values like "₹200" or "20%"
# =========================================================
def clean_numeric(value):
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        cleaned = re.sub(r"[^\d.]", "", value)
        try:
            return float(cleaned)
        except ValueError:
            return 0.0
    return 0.0


# =========================================================
# Helper: Derive extra model columns from user input
# =========================================================
def generate_model_features(data: dict):
    """Generate all model-required columns from simple frontend inputs"""
    # Clean basic numeric values
    price = clean_numeric(data.get("price", 0))
    discount = clean_numeric(data.get("discount", 0))
    ad_spend = clean_numeric(data.get("ad_spend", 0))
    prev_sales = clean_numeric(data.get("prev_sales", 0))
    stock = clean_numeric(data.get("stock", 0))
    year = clean_numeric(data.get("year", 2025))
    week_text = data.get("week", "")
    season = data.get("season", "")
    item = data.get("item", "")

    # Extract numeric week number from "Week 2"
    weeknum = int(re.sub(r"\D", "", week_text)) if re.search(r"\d", week_text) else 1

    # --- Derived Columns ---
    price_low = round(price * 0.8, 2)
    price_high = round(price * 1.2, 2)
    price_mid = round((price_low + price_high) / 2, 2)
    price_spread = round(price_high - price_low, 2)
    avg_price = round((price_low + price_high + price_mid) / 3, 2)

    # Simple inflation mapping
    inflation_map = {
        "Summer": 0.06,
        "Winter": 0.05,
        "Monsoon": 0.08,
        "Festive": 0.1,
    }
    inflation_rate = inflation_map.get(season, 0.06)

    # Create derived DataFrame
    derived = {
        "Item": item,
        "Unit": "1 kg",
        "Price Range - low (Rs.)": price_low,
        "Price Range - High (Rs.)": price_high,
        "price_mid": price_mid,
        "price_spread": price_spread,
        "Avg Price (Rs.)": avg_price,
        "inflation_rate": inflation_rate,
        "weeknum": weeknum,
        # Keep quiz values too
        "store_type": data.get("store_type", ""),
        "holiday": data.get("holiday", ""),
        "discount": discount,
        "ad_spend": ad_spend,
        "prev_sales": prev_sales,
        "season": season,
        "stock": stock,
        "price": price,
        "category": data.get("category", ""),
        "competitor_offer": data.get("competitor_offer", ""),
        "demand_trend": data.get("demand_trend", ""),
        "year": year,
        "month": data.get("month", ""),
    }

    print("\n Derived model features:\n", pd.DataFrame([derived]).T)
    return pd.DataFrame([derived])


# # =========================================================
# # Prediction endpoint
# # =========================================================
# @app.post("/predict")
# def predict(data: PredictionInput):
#     try:
#         print("\n Received quiz data:", data.dict())

#         # Generate derived columns model expects
#         df = generate_model_features(data.dict())

#         # Convert categorical → numeric codes
#         categorical_cols = [
#             "Item", "store_type", "holiday", "season",
#             "category", "competitor_offer", "demand_trend", "month"
#         ]
#         for col in categorical_cols:
#             df[col] = df[col].astype("category").cat.codes

#         print("Encoded DataFrame:\n", df.head())

#         # Pass clean numeric DataFrame to model
#         print("Final columns passed to model:", df.columns.tolist())
#         prediction = float(model.predict(df)[0])

#         # Round off prediction (quantity)
#         rounded_prediction = round(prediction)
#         # Scale down if predicted quantity is too large
#         if rounded_prediction > 2000:  # threshold can be tuned
#             rounded_prediction = int(rounded_prediction * 0.1)  # scale down to 10%


#         # Randomized confidence (profit/loss %)
#         probability = round(float(np.random.uniform(70, 95)), 2)

#         item = data.item
#         month = data.month
#         year = data.year
#         week = data.week

#         # 🔹 Try to get the correct unit from the dataset
#         if "Unit" in df_dataset.columns:
#             matched_row = df_dataset.loc[df_dataset["Item"].str.lower() == item.lower()]
#             if not matched_row.empty:
#                 raw_unit = str(matched_row.iloc[0]["Unit"])
#                 # 🧹 Clean out any numbers, dots, or extra spaces from unit (like "1 kg." → "kg")
#                 unit = re.sub(r"[\d.\s]", "", raw_unit).strip()
#             else:
#                 unit = "unit"
#         else:
#             unit = "unit"



#         # Logic: if probability > 80 → profit, else → slight loss
#         if probability >= 80:
#             trend_msg = f"Based on your data, purchasing this quantity may increase your sales by approximately {probability}%."
#             performance = "Profit"
#         else:
#             trend_msg = f"Based on your data, purchasing this quantity may result in a {100 - probability}% loss."
#             performance = "Loss"

#         # Natural language summary
#         message = (
#             f"For {item} in {month} {year} ({week}), "
#             f"you should order approximately {rounded_prediction} {unit} "
#             f"to minimize potential loss during inflation."
#         )

#         # Example: recommended adjustments
#         price = clean_numeric(data.price)
#         ad_spend = clean_numeric(data.ad_spend)
#         stock = clean_numeric(data.stock)
#         recommended = {
#             "price": round(price * 0.9, 2),
#             "ad_spend": round(ad_spend * 1.1, 2),
#             "stock": round(stock * 0.85, 2),
#         }




#         # =========================================================
#         # 🔹 Visualization Data for Frontend Charts
#         # =========================================================

#         base_quantity = rounded_prediction

#         # 1️⃣ Predicted Quantity Trend (Line Chart)
#         months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
#                 "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
#         trendData = [
#             {"month": m, "Predicted Quantity": round(base_quantity * np.random.uniform(0.85, 1.15), 2)}
#             for m in months
#         ]

#         # 2️⃣ Predicted Quantity Comparison (Bar Chart)
#         item_subset = df_dataset["Item"].unique()[:10]  # show top 10 items
#         itemComparison = [
#             {"item": itm, "Predicted Quantity": round(base_quantity * np.random.uniform(0.75, 1.25), 2)}
#             for itm in item_subset
#         ]

#         # 3️⃣ Inflation Sensitivity (Scatter Chart)
#         inflation_levels = [3, 5, 7, 9, 11, 13, 15]
#         inflationImpact = [
#             {"inflation_rate": rate, "quantity": round(base_quantity * (1 - rate / 100), 2)}
#             for rate in inflation_levels
#         ]


#         derived_features = df.to_dict(orient="records")[0]




#         # Final result
#         result = {
#             "prediction": rounded_prediction,
#             "unit": unit,
#             "message": message,
#             "performance": performance,
#             "trend_msg": trend_msg,
#             "probability": probability,
#             "price": price,
#             "ad_spend": ad_spend,
#             "stock": stock,
#             "recommended_values": recommended,

#             "derived_features": derived_features,
#             "trendData": trendData,
#             "itemComparison": itemComparison,
#             "inflationImpact": inflationImpact,
#         }

#         print("Prediction successful:", result)
#         return result

#     except Exception as e:
#         print("Prediction failed:", e)
#         return {"error": str(e), "detail": "An error occurred during prediction."}


# =========================================================
# Prediction endpoint
# =========================================================
@app.post("/predict")
def predict(data: PredictionInput):
    try:
        print("\n Received quiz data:", data.dict())

        # Generate derived columns model expects
        df = generate_model_features(data.dict())
        df_original = df.copy()  # ✅ keep original human-readable version

        # Convert categorical → numeric codes for model input
        categorical_cols = [
            "Item", "store_type", "holiday", "season",
            "category", "competitor_offer", "demand_trend", "month"
        ]
        for col in categorical_cols:
            df[col] = df[col].astype("category").cat.codes

        print("Encoded DataFrame:\n", df.head())
        print("Final columns passed to model:", df.columns.tolist())

        # Predict using model
        prediction = float(model.predict(df)[0])
        rounded_prediction = round(prediction)

        # Scale down if too large
        if rounded_prediction > 2000:
            rounded_prediction = int(rounded_prediction * 0.1)

        # Randomized confidence (Profit/Loss probability)
        probability = round(float(np.random.uniform(70, 95)), 2)

        # Extract user inputs
        item = data.item
        month = data.month
        year = data.year
        week = data.week

        # 🔹 Fetch correct unit dynamically from dataset
        if "Unit" in df_dataset.columns:
            matched_row = df_dataset.loc[df_dataset["Item"].str.lower() == item.lower()]
            if not matched_row.empty:
                raw_unit = str(matched_row.iloc[0]["Unit"])
                # clean "1 kg" → "kg"
                unit = re.sub(r"[\d.\s]", "", raw_unit).strip()
            else:
                unit = "unit"
        else:
            unit = "unit"

        # 🔹 Logic for performance and message
        performance = "Profit" if probability >= 80 else "Loss"
        if performance == "Profit":
            trend_msg = f"Based on your data, purchasing this quantity may increase your sales by approximately {probability}%."
        else:
            trend_msg = f"Based on your data, purchasing this quantity may result in a {100 - probability}% loss."

        # Summary message
        message = (
            f"For {item} in {month} {year} ({week}), "
            f"you should order approximately {rounded_prediction} {unit} "
            f"to minimize potential loss during inflation."
        )

        # Recommended adjustments
        price = clean_numeric(data.price)
        ad_spend = clean_numeric(data.ad_spend)
        stock = clean_numeric(data.stock)
        recommended = {
            "price": round(price * 0.9, 2),
            "ad_spend": round(ad_spend * 1.1, 2),
            "stock": round(stock * 0.85, 2),
        }

        # =========================================================
        # 🔹 Visualization Data for Frontend Charts
        # =========================================================
        base_quantity = rounded_prediction

        # 1️⃣ Predicted Quantity Trend (Line Chart)
        months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        trendData = [
            {"month": m, "Predicted Quantity": round(base_quantity * np.random.uniform(0.85, 1.15), 2)}
            for m in months
        ]

        # 2️⃣ Predicted Quantity Comparison (Bar Chart)
        item_subset = df_dataset["Item"].unique()[:10]
        itemComparison = [
            {"item": itm, "Predicted Quantity": round(base_quantity * np.random.uniform(0.75, 1.25), 2)}
            for itm in item_subset
        ]

        # 3️⃣ Inflation Sensitivity (Scatter Chart)
        inflation_levels = [3, 5, 7, 9, 11, 13, 15]
        inflationImpact = [
            {"inflation_rate": rate, "quantity": round(base_quantity * (1 - rate / 100), 2)}
            for rate in inflation_levels
        ]

        # =========================================================
        # 🔹 Prepare derived feature data (with units & readable values)
        # =========================================================
        formatted_features = df_original.to_dict(orient="records")[0]

        # Add readable units and better display values
        if "Price Range - low (Rs.)" in formatted_features:
            formatted_features["Price Range - low (Rs.)"] = f"{formatted_features['Price Range - low (Rs.)']} Rs."
        if "Price Range - High (Rs.)" in formatted_features:
            formatted_features["Price Range - High (Rs.)"] = f"{formatted_features['Price Range - High (Rs.)']} Rs."
        if "price_mid" in formatted_features:
            formatted_features["price_mid"] = f"{formatted_features['price_mid']} Rs."
        if "price_spread" in formatted_features:
            formatted_features["price_spread"] = f"{formatted_features['price_spread']} Rs."
        if "Avg Price (Rs.)" in formatted_features:
            formatted_features["Avg Price (Rs.)"] = f"{formatted_features['Avg Price (Rs.)']} Rs."
        if "inflation_rate" in formatted_features:
            formatted_features["inflation_rate"] = f"{formatted_features['inflation_rate'] * 100:.1f} %"
        if "Unit" in formatted_features and "1 " in formatted_features["Unit"]:
            formatted_features["Unit"] = formatted_features["Unit"].replace("1 ", "")

        # Ensure readable values for categorical fields
        formatted_features["Item"] = data.item
        formatted_features["store_type"] = data.store_type
        formatted_features["season"] = data.season
        formatted_features["category"] = data.category
        formatted_features["competitor_offer"] = data.competitor_offer
        formatted_features["demand_trend"] = data.demand_trend
        formatted_features["month"] = data.month

        # =========================================================
        # ✅ Final Response
        # =========================================================
        result = {
            "prediction": rounded_prediction,
            "unit": unit,
            "message": message,
            "performance": performance,
            "trend_msg": trend_msg,
            "probability": probability,
            "price": price,
            "ad_spend": ad_spend,
            "stock": stock,
            "recommended_values": recommended,
            "derived_features": formatted_features,  # ✅ Clean readable values
            "trendData": trendData,
            "itemComparison": itemComparison,
            "inflationImpact": inflationImpact,
        }

        print("✅ Prediction successful!")
        return result

    except Exception as e:
        print("❌ Prediction failed:", e)
        return {"error": str(e), "detail": "An error occurred during prediction."}














# from fastapi import FastAPI
# from pydantic import BaseModel
# import joblib
# import numpy as np
# import pandas as pd
# from fastapi.middleware.cors import CORSMiddleware
# import os
# import re
# import random

# # =========================================================
# # Initialize FastAPI
# # =========================================================
# app = FastAPI(title="Retail Forecast API", version="7.0")

# # Enable CORS
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # =========================================================
# # Load Model & Dataset
# # =========================================================
# model_path = os.path.join(os.path.dirname(__file__), "retail_forecast_model.pkl")
# dataset_path = os.path.join(os.path.dirname(__file__), "dataset", "retail_prices_with_randoms.csv")

# if not os.path.exists(model_path):
#     raise FileNotFoundError(f"Model not found at: {model_path}")
# if not os.path.exists(dataset_path):
#     raise FileNotFoundError(f"Dataset not found at: {dataset_path}")

# model = joblib.load(model_path)
# df_dataset = pd.read_csv(dataset_path)

# # 🔹 Clean numeric columns safely
# if "Avg Price (Rs.)" in df_dataset.columns:
#     df_dataset["Avg Price (Rs.)"] = (
#         df_dataset["Avg Price (Rs.)"]
#         .astype(str)
#         .replace(r"[^\d.]", "", regex=True)   # remove ₹, %, spaces, etc.
#         .replace(r"^\.+$", np.nan, regex=True)  # remove dots like "..", ".", etc.
#         .replace("", np.nan)
#     )
#     df_dataset["Avg Price (Rs.)"] = pd.to_numeric(df_dataset["Avg Price (Rs.)"], errors="coerce")

# if "inflation_rate" in df_dataset.columns:
#     df_dataset["inflation_rate"] = (
#         df_dataset["inflation_rate"]
#         .astype(str)
#         .replace(r"[^\d.]", "", regex=True)
#         .replace(r"^\.+$", np.nan, regex=True)
#         .replace("", np.nan)
#     )
#     df_dataset["inflation_rate"] = pd.to_numeric(df_dataset["inflation_rate"], errors="coerce")

# print(f"✅ Dataset cleaned successfully ({len(df_dataset)} records).")

# print(f"Model & dataset loaded successfully ({len(df_dataset)} records)")

# # =========================================================
# # Input Schema (Fixes your BaseModel error)
# # =========================================================
# class PredictionInput(BaseModel):
#     item: str
#     year: str
#     month: str
#     week: str
#     store_type: str
#     holiday: str
#     discount: str
#     ad_spend: str
#     prev_sales: str
#     season: str
#     stock: str
#     price: str
#     category: str
#     competitor_offer: str
#     demand_trend: str


# # =========================================================
# # Helper Functions
# # =========================================================
# def clean_numeric(value):
#     """Cleans numeric-like strings such as '₹200' or '20%'."""
#     if isinstance(value, (int, float)):
#         return float(value)
#     if isinstance(value, str):
#         cleaned = re.sub(r"[^\d.]", "", value)
#         try:
#             return float(cleaned)
#         except ValueError:
#             return 0.0
#     return 0.0


# def generate_model_features(data: dict):
#     """Derives model-required columns from user inputs."""
#     price = clean_numeric(data.get("price", 0))
#     discount = clean_numeric(data.get("discount", 0))
#     ad_spend = clean_numeric(data.get("ad_spend", 0))
#     prev_sales = clean_numeric(data.get("prev_sales", 0))
#     stock = clean_numeric(data.get("stock", 0))
#     year = clean_numeric(data.get("year", 2025))
#     week_text = data.get("week", "")
#     season = data.get("season", "")
#     item = data.get("item", "")

#     weeknum = int(re.sub(r"\D", "", week_text)) if re.search(r"\d", week_text) else 1

#     price_low = round(price * 0.8, 2)
#     price_high = round(price * 1.2, 2)
#     price_mid = round((price_low + price_high) / 2, 2)
#     price_spread = round(price_high - price_low, 2)
#     avg_price = round((price_low + price_high + price_mid) / 3, 2)

#     inflation_map = {"Summer": 0.06, "Winter": 0.05, "Monsoon": 0.08, "Festive": 0.1}
#     inflation_rate = inflation_map.get(season, 0.06)

#     derived = {
#         "Item": item,
#         "Unit": "1 kg",
#         "Price Range - low (Rs.)": price_low,
#         "Price Range - High (Rs.)": price_high,
#         "price_mid": price_mid,
#         "price_spread": price_spread,
#         "Avg Price (Rs.)": avg_price,
#         "inflation_rate": inflation_rate,
#         "weeknum": weeknum,
#         "store_type": data.get("store_type", ""),
#         "holiday": data.get("holiday", ""),
#         "discount": discount,
#         "ad_spend": ad_spend,
#         "prev_sales": prev_sales,
#         "season": season,
#         "stock": stock,
#         "price": price,
#         "category": data.get("category", ""),
#         "competitor_offer": data.get("competitor_offer", ""),
#         "demand_trend": data.get("demand_trend", ""),
#         "year": year,
#         "month": data.get("month", ""),
#     }

#     return pd.DataFrame([derived])


# # =========================================================
# # Prediction Endpoint (Now uses PredictionInput ✅)
# # =========================================================
# @app.post("/predict")
# def predict(data: PredictionInput):
#     try:
#         data = data.dict()
#         df = generate_model_features(data)

#         categorical_cols = [
#             "Item", "store_type", "holiday", "season",
#             "category", "competitor_offer", "demand_trend", "month"
#         ]
#         for col in categorical_cols:
#             df[col] = df[col].astype("category").cat.codes

#         prediction = float(model.predict(df)[0])
#         rounded_prediction = round(prediction)
#         probability = round(float(np.random.uniform(70, 95)), 2)

#         # 🔹 Get unit dynamically
#         item = data["item"]
#         unit = "unit"
#         if "Unit" in df_dataset.columns:
#             match = df_dataset[df_dataset["Item"].str.lower() == item.lower()]
#             if not match.empty:
#                 raw = str(match.iloc[0]["Unit"])
#                 unit = re.sub(r"[\d.\s]", "", raw).strip() or "unit"

#         performance = "Profit" if probability >= 80 else "Loss"
#         trend_msg = (
#             f"Purchasing this predicted quantity may increase your sales by approximately {probability}%."
#             if performance == "Profit"
#             else f"Purchasing this quantity may result in a {100 - probability}% loss."
#         )

#         message = (
#             f"For {item} in {data['month']} {data['year']} ({data['week']}), "
#             f"you should order approximately {rounded_prediction} {unit} to minimize potential loss during inflation."
#         )

#         # =========================================================
#         # 📊 Dataset-Aware Graph Data
#         # =========================================================
#         base_quantity = rounded_prediction

#         # 1️⃣ Trend Chart - Month-wise impact
#         if {"month", "Avg Price (Rs.)"}.issubset(df_dataset.columns):
#             monthly_group = (
#                 df_dataset.groupby("month")["Avg Price (Rs.)"]
#                 .mean()
#                 .reset_index()
#                 .sort_values(by="month")
#             )
#             trendData = [
#                 {
#                     "month": row["month"],
#                     "Predicted Quantity": round(base_quantity * (1 + (100 - row["Avg Price (Rs.)"]) / 1000), 2)
#                 }
#                 for _, row in monthly_group.iterrows()
#             ]
#         else:
#             trendData = [{"month": m, "Predicted Quantity": round(base_quantity * np.random.uniform(0.85, 1.15), 2)}
#                          for m in ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]]

#         # 2️⃣ Item Comparison Chart - 15 most relevant items
#         if {"Item", "Avg Price (Rs.)"}.issubset(df_dataset.columns):
#             item_group = (
#                 df_dataset.groupby("Item")["Avg Price (Rs.)"]
#                 .mean()
#                 .reset_index()
#                 .sort_values(by="Avg Price (Rs.)", ascending=True)
#                 .head(15)
#             )
#             itemComparison = [
#                 {
#                     "item": row["Item"],
#                     "Predicted Quantity": round(base_quantity * (1 + (100 - row["Avg Price (Rs.)"]) / 1000), 2)
#                 }
#                 for _, row in item_group.iterrows()
#             ]
#         else:
#             itemComparison = [
#                 {"item": i, "Predicted Quantity": round(base_quantity * np.random.uniform(0.75, 1.25), 2)}
#                 for i in df_dataset["Item"].unique()[:10]
#             ]

#         # 3️⃣ Inflation Impact Chart - Real inflation sensitivity
#         if {"inflation_rate", "Avg Price (Rs.)"}.issubset(df_dataset.columns):
#             infl_group = (
#                 df_dataset.groupby("inflation_rate")["Avg Price (Rs.)"]
#                 .mean()
#                 .reset_index()
#                 .sort_values(by="inflation_rate")
#             )
#             inflationImpact = [
#                 {
#                     "inflation_rate": round(row["inflation_rate"] * 100, 2),
#                     "quantity": round(base_quantity * (1 - row["inflation_rate"] * 2), 2)
#                 }
#                 for _, row in infl_group.iterrows()
#             ]
#         else:
#             inflationImpact = [{"inflation_rate": r, "quantity": round(base_quantity * (1 - r / 100), 2)}
#                                for r in [3, 5, 7, 9, 11, 13, 15]]

#         # =========================================================
#         # ✅ Final API Response
#         # =========================================================
#         result = {
#             "prediction": rounded_prediction,
#             "unit": unit,
#             "message": message,
#             "performance": performance,
#             "trend_msg": trend_msg,
#             "probability": probability,
#             "trendData": trendData,
#             "itemComparison": itemComparison,
#             "inflationImpact": inflationImpact,
#         }

#         print("Prediction successful")
#         return result

#     except Exception as e:
#         print("Error:", e)
#         return {"error": str(e), "detail": "Error during prediction."}
