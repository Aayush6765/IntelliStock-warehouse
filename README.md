
# IntelliStock - Intelligent Warehouse Management System

IntelliStock is a warehouse management and business intelligence
application designed to simplify inventory operations, monitor
stock levels, and support intelligent replenishment planning.

## Features

- Centralized warehouse management dashboard
- SKU-based product management
- Multiple warehouse and bin management
- Real-time inventory tracking
- Warehouse-level low-stock identification
- Stock receipts, issues, transfers and adjustments
- Stock transaction history
- Supplier management
- Purchase order management
- Goods receipt and dispatch management
- AI-powered demand forecasting
- Inventory shortage prediction
- Intelligent replenishment recommendations
- Historical demand visualization

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React

### Backend
- Next.js API Routes
- Python
- FastAPI
- PostgreSQL

### Machine Learning
- LightGBM
- Scikit-learn
- Pandas
- NumPy
- Joblib

## Hybrid Demand Forecasting

IntelliStock uses a hybrid forecasting approach combining
historical retail demand patterns with live warehouse
transaction data.

The LightGBM model learns from the Kaggle Store Item Demand
Forecasting dataset. Actual PostgreSQL ISSUE transactions
are used to construct product-specific demand history
during forecasting.

The system supports:

- 7-day, 14-day and 30-day forecasts
- Product-specific demand prediction
- Warehouse-specific inventory balances
- Projected inventory shortages
- Stock risk classification
- Suggested replenishment quantities
- Insufficient-data detection

## Model Performance

Evaluation dataset: Kaggle Store Item Demand Forecasting

| Metric | Result |
|---|---:|
| Historical records | 913,000 |
| Training records | 884,000 |
| Testing records | 15,000 |
| MAE | 5.37 |
| RMSE | 6.97 |
| LightGBM WAPE | 12.00% |
| Seasonal-naive WAPE | 21.39% |
| Relative WAPE reduction | 43.92% |

Evaluation uses a chronological rolling one-day-ahead holdout.

These results measure external historical forecasting
performance. Actual warehouse forecasting accuracy
has not yet been validated.

## Prerequisites

- Node.js and npm
- Python 3.13 (tested environment)
- PostgreSQL 14 or later
- Git

## Installation

Clone the repository and open the project directory.

Install JavaScript dependencies:

    npm ci

Install Python dependencies:

    python -m pip install -r backend/demand_forecasting/requirements.txt

Create a .env.local file using .env.example as a reference.

Configure DATABASE_URL with your PostgreSQL connection string.

Create the PostgreSQL database and apply db/schema.sql
using pgAdmin or the PostgreSQL command-line client.

Ensure PostgreSQL is running before starting the application.

## Running the Application

Start IntelliStock using a single command:

    npm run dev

This automatically starts:

- Next.js on port 3000
- Hybrid FastAPI forecasting service on port 8003

Open the application:

    http://localhost:3000

Forecasting dashboard:

    http://localhost:3000/forecasting

No separate Python server command is required.

## Model Retraining

The existing trained model is loaded automatically at startup.

To retrain the model manually:

    python backend/demand_forecasting/train_hybrid_model.py

The original historical dataset must be available at:

    backend/dataset/store_item_demand/train.csv/train.csv

## Project Structure

    IntelliStock-Warehouse/
    |-- app/
    |-- backend/
    |   |-- dataset/
    |   |-- demand_forecasting/
    |   |   |-- artifacts/
    |   |   |-- database.py
    |   |   |-- hybrid_api.py
    |   |   |-- train_hybrid_model.py
    |   |   |-- requirements.txt
    |   |   |-- README.txt
    |-- components/
    |-- db/
    |-- lib/
    |-- public/
    |-- package.json
    |-- README.md

## Current Limitations

- Forecasting requires sufficient recorded demand history.
- Days without recorded ISSUE transactions are treated as
  zero recorded demand, which may not reflect unmet demand.
- Warehouse forecasting accuracy requires further validation.
- Replenishment suggestions do not account for supplier lead
  times or incoming purchase orders.
- Authentication and production deployment security require
  further development.

## Security and Privacy

Database credentials and private business records must not
be committed to version control.

The application is intended for local development and
controlled demonstration until production security
requirements are implemented.

## Project Status

Core warehouse management and hybrid demand forecasting
have been implemented and tested in a local environment.

Further testing and validation are required before
production deployment.
