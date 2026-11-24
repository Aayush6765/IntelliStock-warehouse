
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
    Legend,
} from "recharts";

type Product = {
    id: string;
    name: string;
    sku: string;
    unit: string;
    onHand: number;
    isActive: boolean;
};

type Warehouse = {
    warehouseId: string;
    warehouseName: string;
};

type Forecast = {
    status: "success" | "insufficient_data";
    message?: string;
    warning?: string;
    product_name: string;
    warehouse_name: string;
    current_stock: number;
    reorder_level: number;
    days: number;
    model: string;
    history_days?: number;
    observed_issue_days?: number;
    total_recorded_demand?: number;
    total_predicted_demand: number | null;
    average_daily_demand?: number;
    projected_stock?: number;
    projected_shortage?: number;
    suggested_reorder: number | null;
    stockout_risk?: string;
    history: {
        date: string;
        demand: number;
    }[];
    forecast: {
        date: string;
        predicted_demand: number;
    }[];
};

type Metrics = {
    historical_records: number;
    training_records: number;
    testing_records: number;
    mae: number;
    rmse: number;
    wape: number;
    baseline_wape: number;
    evaluation_source: string;
    evaluation_type: string;
};

const API = "http://127.0.0.1:8003";

const panel =
    "rounded-xl border border-slate-700 bg-slate-900 p-5";

const field =
    "w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-3 text-white";

async function getJSON<T>(url: string): Promise<T> {
    const response = await fetch(url, {
        cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            typeof data.detail === "string"
                ? data.detail
                : `Request failed: ${response.status}`
        );
    }

    return data as T;
}

export default function ForecastingPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [productId, setProductId] = useState("");
    const [warehouseId, setWarehouseId] = useState("");
    const [days, setDays] = useState(7);

    const [result, setResult] = useState<Forecast | null>(null);
    const [metrics, setMetrics] = useState<Metrics | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [metricsError, setMetricsError] = useState("");

    useEffect(() => {
        async function initialize() {
            try {
                const [p, locations] = await Promise.all([
                    getJSON<Product[]>("/api/products"),
                    getJSON<Warehouse[]>("/api/locations"),
                ]);

                const active = p.filter((item) => item.isActive);

                const unique = Array.from(
                    new Map(
                        locations.map((w) => [w.warehouseId, w])
                    ).values()
                );

                setProducts(active);
                setWarehouses(unique);

                setProductId(
                    active.find((p) => Number(p.onHand) > 0)?.id ||
                    active[0]?.id ||
                    ""
                );

                setWarehouseId(unique[0]?.warehouseId || "");
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Could not load database records."
                );
            }
        }

        initialize();

        getJSON<Metrics>(`${API}/metrics`)
            .then(setMetrics)
            .catch(() =>
                setMetricsError("Model metrics unavailable.")
            );
    }, []);

    const product = products.find((p) => p.id === productId);
    const unit = product?.unit || "units";

    const success = result?.status === "success";

    const chartData = result
        ? [
            ...result.history.map((row) => ({
                date: row.date.slice(5),
                historical: row.demand,
                predicted: null,
            })),
            ...result.forecast.map((row) => ({
                date: row.date.slice(5),
                historical: null,
                predicted: row.predicted_demand,
            })),
        ]
        : [];

    function clearResult() {
        setResult(null);
        setError("");
    }

    async function generateForecast() {
        setLoading(true);
        clearResult();

        try {
            const params = new URLSearchParams({
                product_id: productId,
                warehouse_id: warehouseId,
                days: String(days),
            });

            const data = await getJSON<Forecast>(
                `${API}/forecast?${params}`
            );

            setResult(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to generate forecast."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="space-y-6 p-6 text-slate-100">
            <div>
                <p className="text-sm font-semibold text-blue-400">
                    INTELLISTOCK AI
                </p>

                <h1 className="mt-1 text-3xl font-bold">
                    Intelligent Demand Forecasting
                </h1>

                <p className="mt-2 text-slate-400">
                    Hybrid LightGBM forecasting and inventory
                    replenishment planning.
                </p>
            </div>

            <div className="rounded-xl border border-blue-700 bg-blue-950/40 p-4 text-sm text-blue-200">
                Hybrid forecasting uses historical Kaggle sales
                patterns and live PostgreSQL stock transactions.
                Warehouse forecasting accuracy is not yet validated.
            </div>

            <div className={panel}>
                <h2 className="mb-4 text-lg font-semibold">
                    Forecast Configuration
                </h2>

                <div className="grid gap-4 md:grid-cols-3">
                    <div>
                        <label className="mb-2 block text-sm text-slate-400">
                            Warehouse
                        </label>

                        <select
                            className={field}
                            value={warehouseId}
                            disabled={loading}
                            onChange={(e) => {
                                setWarehouseId(e.target.value);
                                clearResult();
                            }}
                        >
                            {warehouses.map((w) => (
                                <option
                                    key={w.warehouseId}
                                    value={w.warehouseId}
                                >
                                    {w.warehouseName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm text-slate-400">
                            Product
                        </label>

                        <select
                            className={field}
                            value={productId}
                            disabled={loading}
                            onChange={(e) => {
                                setProductId(e.target.value);
                                clearResult();
                            }}
                        >
                            {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name} - {p.sku}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm text-slate-400">
                            Forecast Horizon
                        </label>

                        <select
                            className={field}
                            value={days}
                            disabled={loading}
                            onChange={(e) => {
                                setDays(Number(e.target.value));
                                clearResult();
                            }}
                        >
                            <option value={7}>Next 7 days</option>
                            <option value={14}>Next 14 days</option>
                            <option value={30}>Next 30 days</option>
                        </select>
                    </div>
                </div>

                <button
                    onClick={generateForecast}
                    disabled={loading || !productId || !warehouseId}
                    className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                    {loading
                        ? "Generating AI Forecast..."
                        : "Generate AI Forecast"}
                </button>

                {error && (
                    <div className="mt-4 rounded-lg bg-red-950 p-3 text-red-300">
                        {error}
                    </div>
                )}
            </div>

            {result && (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {[
                            {
                                label: "Current Stock",
                                value: result.current_stock,
                                color: "text-white",
                            },
                            {
                                label: "Predicted Demand",
                                value: result.total_predicted_demand?.toFixed(2) ?? "N/A",
                                color: "text-blue-400",
                            },
                            {
                                label: "Projected Stock",
                                value: result.projected_stock?.toFixed(2) ?? "N/A",
                                color: "text-amber-400",
                            },
                            {
                                label: "Suggested Reorder",
                                value: result.suggested_reorder ?? "N/A",
                                color: "text-emerald-400",
                            },
                        ].map((item) => (
                            <div key={item.label} className={panel}>
                                <p className="text-sm text-slate-400">
                                    {item.label}
                                </p>

                                <p className={`mt-3 text-3xl font-bold ${item.color}`}>
                                    {item.value}
                                </p>

                                <p className="mt-2 text-xs text-slate-500">
                                    {unit}
                                </p>
                            </div>
                        ))}
                    </div>

                    {!success && (
                        <div className="rounded-xl border border-amber-700 bg-amber-950/40 p-5">
                            <h2 className="font-semibold text-amber-300">
                                Insufficient Demand History
                            </h2>

                            <p className="mt-2 text-sm text-amber-200">
                                {result.message}
                            </p>

                            <p className="mt-2 text-sm text-slate-400">
                                Record genuine outgoing stock transactions
                                to build usable demand history.
                                No artificial forecast has been generated.
                            </p>
                        </div>
                    )}

                    {success && (
                        <div className={panel}>
                            <h2 className="text-lg font-semibold">
                                Inventory Recommendation
                            </h2>

                            <p className={`mt-3 font-bold ${result.stockout_risk === "HIGH"
                                    ? "text-red-400"
                                    : result.stockout_risk === "MEDIUM"
                                        ? "text-amber-400"
                                        : "text-emerald-400"
                                }`}>
                                Inventory Risk: {result.stockout_risk}
                            </p>

                            <p className="mt-3 text-slate-300">
                                {result.product_name} has{" "}
                                {result.current_stock} {unit} in stock.
                                Predicted demand over {result.days} days
                                is {result.total_predicted_demand?.toFixed(2)}.
                            </p>

                            <p className="mt-2 text-slate-300">
                                Reorder level: {result.reorder_level} {unit}.
                                Suggested replenishment:{" "}
                                <strong>{result.suggested_reorder}</strong>{" "}
                                {unit}.
                            </p>

                            <p className="mt-2 text-slate-300">
                                Projected shortage:{" "}
                                {result.projected_shortage?.toFixed(2)} {unit}.
                            </p>

                            <p className="mt-3 text-xs text-slate-400">
                                History: {result.history_days} days |
                                Recorded demand days: {result.observed_issue_days} |
                                Total recorded demand: {result.total_recorded_demand}
                            </p>

                            <p className="mt-3 text-sm text-amber-300">
                                {result.warning}
                            </p>

                            <p className="mt-2 text-xs text-slate-500">
                                Supplier lead times and incoming purchase
                                orders are not included.
                            </p>
                        </div>
                    )}

                    {chartData.length > 0 && (
                        <div className={panel}>
                            <h2 className="text-lg font-semibold">
                                Historical vs Predicted Demand
                            </h2>

                            <p className="mb-5 mt-1 text-sm text-slate-400">
                                {result.product_name} | {result.warehouse_name}
                            </p>

                            <div className="h-[350px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData}>
                                        <CartesianGrid
                                            stroke="#334155"
                                            strokeDasharray="3 3"
                                        />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#94a3b8"
                                            minTickGap={20}
                                        />
                                        <YAxis stroke="#94a3b8" />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: "#0f172a",
                                                borderColor: "#475569",
                                                color: "#ffffff",
                                            }}
                                        />
                                        <Legend />

                                        <Line
                                            type="linear"
                                            dataKey="historical"
                                            name="Recorded Warehouse Demand"
                                            stroke="#38bdf8"
                                            strokeWidth={2}
                                            dot={false}
                                        />

                                        <Line
                                            type="linear"
                                            dataKey="predicted"
                                            name="Hybrid LightGBM Forecast"
                                            stroke="#34d399"
                                            strokeWidth={3}
                                            strokeDasharray="5 5"
                                            dot={{ r: 3 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {success && (
                        <div className={panel}>
                            <h2 className="mb-4 text-lg font-semibold">
                                Daily Demand Predictions
                            </h2>

                            <div className="max-h-80 overflow-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="sticky top-0 bg-slate-800 text-slate-400">
                                        <tr>
                                            <th className="p-3">Date</th>
                                            <th className="p-3">Predicted Demand</th>
                                            <th className="p-3">Projected Stock</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {result.forecast.map((row, index) => {
                                            const cumulative = result.forecast
                                                .slice(0, index + 1)
                                                .reduce(
                                                    (sum, r) =>
                                                        sum + r.predicted_demand,
                                                    0
                                                );

                                            const remaining =
                                                result.current_stock - cumulative;

                                            return (
                                                <tr
                                                    key={row.date}
                                                    className="border-b border-slate-800"
                                                >
                                                    <td className="p-3">
                                                        {row.date}
                                                    </td>

                                                    <td className="p-3 text-blue-400">
                                                        {row.predicted_demand.toFixed(2)}
                                                    </td>

                                                    <td className={`p-3 ${remaining < 0
                                                            ? "text-red-400"
                                                            : "text-emerald-400"
                                                        }`}>
                                                        {remaining < 0
                                                            ? `Shortfall: ${Math.abs(remaining).toFixed(2)}`
                                                            : remaining.toFixed(2)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}

            {metricsError && (
                <p className="text-sm text-amber-300">
                    {metricsError}
                </p>
            )}

            {metrics && (
                <div className={panel}>
                    <h2 className="text-xl font-semibold">
                        Hybrid LightGBM Model Performance
                    </h2>

                    <p className="mt-2 text-sm text-slate-400">
                        Evaluation source: {metrics.evaluation_source}
                    </p>

                    <div className="my-5 grid gap-3 sm:grid-cols-3">
                        {[
                            ["Historical Records", metrics.historical_records],
                            ["Training Records", metrics.training_records],
                            ["Testing Records", metrics.testing_records],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-lg bg-slate-800 p-4"
                            >
                                <p className="text-sm text-slate-400">
                                    {label}
                                </p>

                                <p className="mt-2 text-xl font-bold">
                                    {value.toLocaleString()}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-800 text-slate-400">
                                <tr>
                                    <th className="p-3">Metric</th>
                                    <th className="p-3">LightGBM</th>
                                    <th className="p-3">Seasonal Naive</th>
                                </tr>
                            </thead>

                            <tbody>
                                <tr className="border-b border-slate-800">
                                    <td className="p-3">MAE</td>
                                    <td className="p-3">{metrics.mae.toFixed(2)}</td>
                                    <td className="p-3">N/A</td>
                                </tr>

                                <tr className="border-b border-slate-800">
                                    <td className="p-3">RMSE</td>
                                    <td className="p-3">{metrics.rmse.toFixed(2)}</td>
                                    <td className="p-3">N/A</td>
                                </tr>

                                <tr className="border-b border-slate-800">
                                    <td className="p-3">WAPE</td>
                                    <td className="p-3 text-emerald-400">
                                        {metrics.wape.toFixed(2)}%
                                    </td>
                                    <td className="p-3">
                                        {metrics.baseline_wape.toFixed(2)}%
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <p className="mt-5 text-sm text-emerald-400">
                        Relative WAPE reduction:{" "}
                        {metrics.baseline_wape > 0
                            ? (
                                (1 - metrics.wape / metrics.baseline_wape) * 100
                            ).toFixed(2) + "%"
                            : "N/A"}
                    </p>

                    <p className="mt-3 text-xs text-slate-400">
                        Evaluation: {metrics.evaluation_type}.
                        These metrics measure external historical
                        forecasting performance, not actual warehouse
                        or multi-day forecasting accuracy.
                    </p>
                </div>
            )}
        </div>
    );
}
