
"use client";

import { useEffect, useState } from "react";
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";
import {
    BrainCircuit,
    RefreshCw,
    TrendingUp,
    CalendarDays,
    Store,
    Package,
    AlertCircle,
    Warehouse,
    ShieldAlert,
    ShoppingCart,
    Clock,
} from "lucide-react";

type ForecastPoint = {
    date: string;
    predicted_sales: number;
};

type ForecastResponse = {
    store_id: number;
    item_id: number;
    forecast_days: number;
    predicted_total: number;
    average_daily_demand: number;
    forecast: ForecastPoint[];
    data_source: string;
    forecast_type: string;
};

type Metrics = {
    model: string;
    validation: {
        baseline: { mae: number; rmse: number; wape_percent: number };
        lightgbm: { mae: number; rmse: number; wape_percent: number };
    };
    validation_method: string;
};

type InventoryRisk = {
    source: string;
    forecastType: string;
    product: {
        id: string;
        sku: string;
        name: string;
        unit: string;
    };
    warehouse: {
        id: string;
        name: string;
    };
    mapping: {
        storeId: number;
        itemId: number;
        note: string;
    };
    inventory: {
        onHand: number;
        reorderLevel: number;
        unit: string;
    };
    demand: {
        horizonDays: number;
        predictedTotal: number;
        averageDaily: number;
        daysOfStockRemaining: number | null;
    };
    risk: "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "NO_DEMAND";
    suggestedReorderQuantity: number;
    recommendation: string;
};

const PRODUCT_ID = "2ddd1bff-f2fe-4925-82cf-672efdc39069";
const WAREHOUSE_ID = "dafa2cad-fcb0-48b9-9adb-597df4491277";

export default function ForecastingPage() {
    const [store, setStore] = useState(1);
    const [item, setItem] = useState(1);
    const [days, setDays] = useState(7);

    const [forecast, setForecast] = useState<ForecastResponse | null>(null);
    const [metrics, setMetrics] = useState<Metrics | null>(null);
    const [inventoryRisk, setInventoryRisk] =
        useState<InventoryRisk | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [riskError, setRiskError] = useState("");

    async function loadData() {
        setLoading(true);
        setError("");
        setRiskError("");

        try {
            const [forecastResponse, metricsResponse, riskResponse] =
                await Promise.all([
                    fetch(
                        `http://localhost:8001/forecast?store_id=${store}&item_id=${item}&days=${days}`,
                        { cache: "no-store" }
                    ),
                    fetch("http://localhost:8001/metrics", {
                        cache: "no-store",
                    }),
                    fetch(
                        `/api/forecasting/inventory-risk?productId=${PRODUCT_ID}&warehouseId=${WAREHOUSE_ID}&storeId=${store}&itemId=${item}&days=${days}`,
                        { cache: "no-store" }
                    ),
                ]);

            const forecastData = await forecastResponse.json();
            const metricsData = await metricsResponse.json();
            const riskData = await riskResponse.json();

            if (!forecastResponse.ok) {
                throw new Error(
                    forecastData.detail || "Could not load forecast"
                );
            }

            if (!metricsResponse.ok) {
                throw new Error(
                    metricsData.detail || "Could not load model metrics"
                );
            }

            setForecast(forecastData);
            setMetrics(metricsData);

            if (!riskResponse.ok) {
                setInventoryRisk(null);
                setRiskError(
                    riskData.error || "Could not calculate inventory risk."
                );
            } else {
                setInventoryRisk(riskData);
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to connect to forecasting services"
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadData();
    }, [store, item, days]);

    const number = (value: number) =>
        new Intl.NumberFormat("en-IN", {
            maximumFractionDigits: 2,
        }).format(value);

    const riskColor = (risk: InventoryRisk["risk"]) => {
        switch (risk) {
            case "CRITICAL":
                return "#dc2626";
            case "HIGH":
                return "#ea580c";
            case "MODERATE":
                return "#d97706";
            case "LOW":
                return "#16a34a";
            default:
                return "#64748b";
        }
    };

    return (
        <div className="forecasting-page">
            <div className="page-heading">
                <div>
                    <div className="eyebrow">ARTIFICIAL INTELLIGENCE</div>
                    <h1>Demand Forecasting</h1>
                    <p className="page-subtitle">
                        Explore machine-learning demand predictions and warehouse
                        inventory risk.
                    </p>
                </div>

                <button
                    className="btn btn-secondary"
                    onClick={() => void loadData()}
                    disabled={loading}
                >
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            <div className="notice notice-warning">
                <AlertCircle size={18} />
                <div>
                    <strong>Demonstration forecasting data</strong>
                    <p>
                        Demand predictions use the Kaggle historical sales dataset.
                        Inventory quantities are read from your actual IntelliStock
                        PostgreSQL database. Kaggle store/item IDs are demonstration
                        mappings and are not actual warehouse demand records.
                    </p>
                </div>
            </div>

            <section className="panel data-panel">
                <div className="list-toolbar">
                    <div>
                        <h2>Forecast configuration</h2>
                        <p>Select a demonstration store, item and prediction horizon.</p>
                    </div>
                </div>

                <div className="form-grid">
                    <label>
                        <Store size={15} /> Store
                        <select
                            value={store}
                            onChange={(e) => setStore(Number(e.target.value))}
                        >
                            {Array.from({ length: 10 }, (_, i) => i + 1).map((id) => (
                                <option key={id} value={id}>
                                    Store {id}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <Package size={15} /> Item
                        <select
                            value={item}
                            onChange={(e) => setItem(Number(e.target.value))}
                        >
                            {Array.from({ length: 50 }, (_, i) => i + 1).map((id) => (
                                <option key={id} value={id}>
                                    Item {id}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <CalendarDays size={15} /> Forecast horizon
                        <select
                            value={days}
                            onChange={(e) => setDays(Number(e.target.value))}
                        >
                            <option value={7}>Next 7 days</option>
                            <option value={14}>Next 14 days</option>
                            <option value={30}>Next 30 days</option>
                        </select>
                    </label>
                </div>
            </section>

            {error && (
                <div className="notice notice-warning">
                    <AlertCircle size={18} />
                    <div>
                        <strong>Forecast unavailable</strong>
                        <p>{error}</p>
                        <p>Check that FastAPI is running on port 8001.</p>
                    </div>
                </div>
            )}

            <div className="metric-grid">
                <Metric
                    title="Predicted total demand"
                    value={loading ? "—" : number(forecast?.predicted_total ?? 0)}
                    note={`Units over ${days} days`}
                    icon={<TrendingUp size={19} />}
                    tone="blue"
                />

                <Metric
                    title="Average daily demand"
                    value={loading ? "—" : number(forecast?.average_daily_demand ?? 0)}
                    note="Predicted units per day"
                    icon={<CalendarDays size={19} />}
                    tone="violet"
                />

                <Metric
                    title="Forecast horizon"
                    value={`${days} days`}
                    note={`Store ${store} · Item ${item}`}
                    icon={<Store size={19} />}
                    tone="green"
                />

                <Metric
                    title="Forecast model"
                    value="LightGBM"
                    note="Gradient boosting regressor"
                    icon={<BrainCircuit size={19} />}
                    tone="amber"
                />
            </div>

            {/* Actual warehouse inventory intelligence */}
            <section className="panel data-panel">
                <div className="panel-heading">
                    <div>
                        <div className="eyebrow">WAREHOUSE INVENTORY INTELLIGENCE</div>
                        <h2>Stockout risk & replenishment</h2>
                        <p>
                            Actual PostgreSQL stock compared with the selected
                            demonstration demand forecast.
                        </p>
                    </div>

                    {inventoryRisk && (
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                borderRadius: 20,
                                padding: "7px 12px",
                                background: `${riskColor(inventoryRisk.risk)}18`,
                                color: riskColor(inventoryRisk.risk),
                                fontWeight: 700,
                                fontSize: 12,
                            }}
                        >
                            <ShieldAlert size={15} />
                            {inventoryRisk.risk.replace("_", " ")}
                        </span>
                    )}
                </div>

                {riskError && (
                    <div className="notice notice-warning">
                        <AlertCircle size={18} />
                        <div>
                            <strong>Inventory risk unavailable</strong>
                            <p>{riskError}</p>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="loading-row">
                        Loading warehouse inventory intelligence…
                    </div>
                ) : inventoryRisk ? (
                    <>
                        <div className="forecast-identity">
                            <div className="forecast-identity-item">
                                <span>Product</span>
                                <strong>{inventoryRisk.product.name}</strong>
                                <small>SKU: {inventoryRisk.product.sku}</small>
                            </div>

                            <div className="forecast-identity-item">
                                <span>Warehouse</span>
                                <strong>{inventoryRisk.warehouse.name}</strong>
                                <small>Active facility</small>
                            </div>
                        </div>
                        <div className="metric-grid">
                            <Metric
                                title="Actual stock on hand"
                                value={number(inventoryRisk.inventory.onHand)}
                                note={inventoryRisk.inventory.unit}
                                icon={<Package size={19} />}
                                tone="blue"
                            />

                            <Metric
                                title="Days of stock remaining"
                                value={
                                    inventoryRisk.demand.daysOfStockRemaining === null
                                        ? "N/A"
                                        : `${number(
                                            inventoryRisk.demand.daysOfStockRemaining
                                        )} days`
                                }
                                note="Estimated using average daily forecast"
                                icon={<Clock size={19} />}
                                tone="violet"
                            />

                            <Metric
                                title="Reorder level"
                                value={number(inventoryRisk.inventory.reorderLevel)}
                                note={inventoryRisk.inventory.unit}
                                icon={<Warehouse size={19} />}
                                tone="green"
                            />

                            <Metric
                                title="Suggested replenishment"
                                value={number(inventoryRisk.suggestedReorderQuantity)}
                                note={inventoryRisk.inventory.unit}
                                icon={<ShoppingCart size={19} />}
                                tone="amber"
                            />
                        </div>

                        <div
                            style={{
                                marginTop: 20,
                                padding: 16,
                                borderRadius: 10,
                                background: `${riskColor(inventoryRisk.risk)}12`,
                                border: `1px solid ${riskColor(inventoryRisk.risk)}45`,
                            }}
                        >
                            <strong
                                style={{
                                    color: riskColor(inventoryRisk.risk),
                                }}
                            >
                                {inventoryRisk.risk === "CRITICAL"
                                    ? "Critical stockout risk"
                                    : inventoryRisk.risk === "HIGH"
                                        ? "High stockout risk"
                                        : inventoryRisk.risk === "MODERATE"
                                            ? "Moderate inventory risk"
                                            : inventoryRisk.risk === "NO_DEMAND"
                                                ? "No forecast demand recorded"
                                                : "Low inventory risk"}
                            </strong>

                            <p style={{ marginTop: 8 }}>
                                {inventoryRisk.recommendation}
                            </p>
                        </div>

                        <p className="page-subtitle" style={{ marginTop: 14 }}>
                            Inventory source: PostgreSQL · Demand source: Kaggle
                            demonstration forecast. No inventory or purchase order has
                            been changed by this analysis.
                        </p>
                    </>
                ) : (
                    !riskError && (
                        <div className="empty-state compact">
                            Inventory intelligence is not available.
                        </div>
                    )
                )}
            </section>

            <section className="panel data-panel">
                <div className="panel-heading">
                    <div>
                        <h2>Predicted demand trend</h2>
                        <p>Daily forecast for the selected store and item.</p>
                    </div>
                </div>

                <div style={{ width: "100%", height: 320, padding: "12px 4px" }}>
                    {loading ? (
                        <div className="loading-row">Loading forecast…</div>
                    ) : forecast?.forecast.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={forecast.forecast}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={(value) =>
                                        new Date(value + "T00:00:00").toLocaleDateString(
                                            "en-IN",
                                            { day: "numeric", month: "short" }
                                        )
                                    }
                                />
                                <YAxis />
                                <Tooltip
                                    formatter={(value) => [
                                        `${number(Number(value))} units`,
                                        "Predicted demand",
                                    ]}
                                    contentStyle={{
                                        backgroundColor: "#111c30",
                                        border: "1px solid #334766",
                                        borderRadius: "12px",
                                        color: "#f1f5ff",
                                        padding: "12px 16px",
                                        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                                    }}
                                    labelStyle={{
                                        color: "#93b4e8",
                                        fontWeight: 700,
                                        marginBottom: 6,
                                    }}
                                    itemStyle={{
                                        color: "#ffffff",
                                        fontSize: 13,
                                    }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="predicted_sales"
                                    name="Predicted demand"
                                    stroke="#2563eb"
                                    strokeWidth={3}
                                    dot={{ r: 3 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state compact">
                            No forecast records available.
                        </div>
                    )}
                </div>
            </section>

            <section className="panel data-panel">
                <div className="panel-heading">
                    <div>
                        <h2>Daily forecast details</h2>
                        <p>Predicted sales quantities by date.</p>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-row">Loading forecast details…</div>
                ) : forecast?.forecast.length ? (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>DATE</th>
                                    <th>STORE</th>
                                    <th>ITEM</th>
                                    <th>PREDICTED DEMAND</th>
                                </tr>
                            </thead>
                            <tbody>
                                {forecast.forecast.map((point) => (
                                    <tr key={point.date}>
                                        <td>
                                            {new Date(point.date + "T00:00:00").toLocaleDateString(
                                                "en-IN"
                                            )}
                                        </td>
                                        <td>{forecast.store_id}</td>
                                        <td>{forecast.item_id}</td>
                                        <td>
                                            <strong>{number(point.predicted_sales)}</strong>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : null}
            </section>

            <section className="panel data-panel">
                <div className="panel-heading">
                    <div>
                        <h2>Model performance</h2>
                        <p>
                            Chronological validation results on historical Kaggle data.
                        </p>
                    </div>
                </div>

                {metrics ? (
                    <>
                        <div className="forecast-model-name">
                            <span>Currently trained model</span>
                            <strong>{metrics.model}</strong>
                        </div>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>METRIC</th>
                                        <th>SEASONAL BASELINE</th>
                                        <th>LIGHTGBM</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>MAE</td>
                                        <td>{number(metrics.validation.baseline.mae)}</td>
                                        <td>
                                            <strong>
                                                {number(metrics.validation.lightgbm.mae)}
                                            </strong>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>RMSE</td>
                                        <td>{number(metrics.validation.baseline.rmse)}</td>
                                        <td>
                                            <strong>
                                                {number(metrics.validation.lightgbm.rmse)}
                                            </strong>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>WAPE (%)</td>
                                        <td>
                                            {number(metrics.validation.baseline.wape_percent)}%
                                        </td>
                                        <td>
                                            <strong>
                                                {number(metrics.validation.lightgbm.wape_percent)}%
                                            </strong>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <p className="page-subtitle" style={{ marginTop: 12 }}>
                            Validation method: {metrics.validation_method}
                        </p>
                    </>
                ) : (
                    <div className="loading-row">
                        {loading
                            ? "Loading model metrics…"
                            : "Model metrics unavailable."}
                    </div>
                )}
            </section>

            <div className="bottom-note">
                <span>IntelliStock AI Demand Forecasting</span>
                <span>Source: Kaggle Store Item Demand Forecasting Challenge</span>
            </div>
        </div>
    );
}

function Metric({
    title,
    value,
    note,
    icon,
    tone,
}: {
    title: string;
    value: string;
    note: string;
    icon: React.ReactNode;
    tone: string;
}) {
    return (
        <div className="metric-card">
            <div className="metric-top">
                <span>{title}</span>
                <span className={`metric-icon ${tone}`}>{icon}</span>
            </div>
            <div className="metric-value">{value}</div>
            <div className="metric-note">{note}</div>
        </div>
    );
}
