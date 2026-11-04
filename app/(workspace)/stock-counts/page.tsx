
"use client";

import { useCallback, useEffect, useState } from "react";

type StockCount = {
    id: number;
    count_number: string;
    warehouse_id: string;
    warehouse_name: string;
    status: string;
    count_date: string;
    total_items: number;
    counted_items: number;
    notes: string | null;
};

type CountItem = {
    id: number;
    sku: string;
    product_name: string;
    bin_code: string;
    system_quantity: string;
    counted_quantity: string | null;
    variance: string | null;
    counted_at: string | null;
};

type CountDetails = {
    stockCount: StockCount;
    items: CountItem[];
};

const WAREHOUSE_ID = "dafa2cad-fcb0-48b9-9adb-597df4491277";

export default function StockCountsPage() {
    const [counts, setCounts] = useState<StockCount[]>([]);
    const [selected, setSelected] = useState<CountDetails | null>(null);
    const [quantities, setQuantities] = useState<Record<number, string>>({});
    const [view, setView] = useState<"counting" | "reconciliation">("counting");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState<number | null>(null);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadCounts = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch("/api/stock-counts");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load stock counts.");
            }

            setCounts(data.stockCounts ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to load stock counts.");
        } finally {
            setLoading(false);
        }
    }, []);

    const openCount = async (id: number) => {
        try {
            setError("");
            setNotice("");

            const response = await fetch(`/api/stock-counts?id=${id}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to open stock count.");
            }

            setSelected(data);

            const values: Record<number, string> = {};
            for (const item of data.items as CountItem[]) {
                values[item.id] = item.counted_quantity ?? "";
            }
            setQuantities(values);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to open stock count.");
        }
    };

    const createCount = async () => {
        try {
            setCreating(true);
            setError("");
            setNotice("");

            const response = await fetch("/api/stock-counts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    warehouseId: WAREHOUSE_ID,
                    notes: "Stock count created from IntelliStock"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to create stock count.");
            }

            setNotice(`Stock count ${data.stockCount.count_number} created successfully.`);
            await loadCounts();
            await openCount(Number(data.stockCount.id));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to create stock count.");
        } finally {
            setCreating(false);
        }
    };

    const saveItem = async (itemId: number) => {
        const value = quantities[itemId];

        if (value === undefined || value.trim() === "" ||
            !/^\d+(\.\d{1,3})?$/.test(value) ||
            !Number.isFinite(Number(value))) {
            setError("Enter a valid quantity with up to 3 decimal places.");
            return;
        }

        try {
            setSaving(itemId);
            setError("");
            setNotice("");

            const response = await fetch("/api/stock-counts", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    itemId,
                    countedQuantity: value
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to save physical count.");
            }

            setNotice("Physical quantity saved successfully.");

            if (selected) {
                await openCount(Number(selected.stockCount.id));
            }

            await loadCounts();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to save physical count.");
        } finally {
            setSaving(null);
        }
    };

    const reconcileCount = async () => {
        if (!selected) return;

        if (countedItems !== totalItems) {
            setError("Please count every item before reconciliation.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to reconcile stock count ${selected.stockCount.count_number}? This will update inventory quantities.`
        );

        if (!confirmed) return;

        try {
            setError("");
            setNotice("");

            const response = await fetch("/api/stock-counts/reconcile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    countId: selected.stockCount.id
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to reconcile stock count.");
            }

            setNotice("Stock count reconciled successfully. Inventory has been updated.");
            await openCount(selected.stockCount.id);
            await loadCounts();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to reconcile stock count.");
        }
    };

    useEffect(() => {
        void loadCounts();
    }, [loadCounts]);
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const requestedView = params.get("view");

        setView(
            requestedView === "reconciliation"
                ? "reconciliation"
                : "counting"
        );
    }, []);

    const totalItems = selected?.items.length ?? 0;
    const countedItems = selected?.items.filter(
        item => item.counted_quantity !== null
    ).length ?? 0;

    const totalVariance = selected?.items.reduce(
        (sum, item) => sum + Number(item.variance ?? 0), 0
    ) ?? 0;

    const visibleCounts = view === "reconciliation"
        ? counts.filter(count => count.status === "IN_PROGRESS")
        : counts;
    const changeView = (nextView: "counting" | "reconciliation") => {
        setView(nextView);

        const params = new URLSearchParams(window.location.search);
        params.set("view", nextView);

        window.history.replaceState(
            null,
            "",
            `${window.location.pathname}?${params.toString()}`
        );
    };

    return (
        <main className="ops-page space-y-6 p-5 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold">
                        {view === "counting" ? "Stock Counting" : "Stock Reconciliation"}
                    </h1>
                    <p className="text-sm text-gray-500">
                        {view === "counting"
                            ? "Record physical stock quantities in your warehouse."
                            : "Review stock count differences and reconcile inventory."}
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => changeView("counting")}
                        className={`rounded-lg px-4 py-2 text-sm font-medium ${view === "counting"
                            ? "bg-blue-600 text-white"
                            : "border border-gray-300"
                            }`}
                    >
                        Stock Counting
                    </button>

                    <button
                        onClick={() => changeView("reconciliation")}
                        className={`rounded-lg px-4 py-2 text-sm font-medium ${view === "reconciliation"
                            ? "bg-blue-600 text-white"
                            : "border border-gray-300"
                            }`}
                    >
                        Reconciliation
                    </button>
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                {view === "counting" && (
                    <button
                        onClick={createCount}
                        disabled={creating}
                        className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {creating ? "Creating..." : "+ New Stock Count"}
                    </button>
                )}
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {notice && (
                <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {notice}
                </div>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 font-semibold text-slate-900">
                    {view === "counting" ? "Stock Count Sessions" : "Counts Awaiting Reconciliation"}
                </h2>

                {loading ? (
                    <p className="text-sm text-slate-500">Loading sessions...</p>
                ) : visibleCounts.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No stock-count sessions yet. Create your first session.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="p-3">Reference</th>
                                    <th className="p-3">Warehouse</th>
                                    <th className="p-3">Progress</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleCounts.map(count => (
                                    <tr key={count.id} className="border-b last:border-0">
                                        <td className="p-3 font-semibold">{count.count_number}</td>
                                        <td className="p-3">{count.warehouse_name}</td>
                                        <td className="p-3">
                                            {count.counted_items}/{count.total_items} items
                                        </td>
                                        <td className="p-3">
                                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                                                {count.status}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            <button
                                                onClick={() => openCount(count.id)}
                                                className="font-semibold text-blue-600 hover:underline"
                                            >
                                                Open
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {selected && (
                <>
                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-xl border bg-white p-4">
                            <p className="text-xs text-slate-500">Count reference</p>
                            <p className="mt-2 font-bold">{selected.stockCount.count_number}</p>
                        </div>

                        <div className="rounded-xl border bg-white p-4">
                            <p className="text-xs text-slate-500">Warehouse</p>
                            <p className="mt-2 font-bold">{selected.stockCount.warehouse_name}</p>
                        </div>

                        <div className="rounded-xl border bg-white p-4">
                            <p className="text-xs text-slate-500">Counting progress</p>
                            <p className="mt-2 font-bold">{countedItems}/{totalItems} items</p>
                        </div>

                        <div className="rounded-xl border bg-white p-4">
                            <p className="text-xs text-slate-500">Total variance</p>
                            <p className={`mt-2 font-bold ${totalVariance > 0 ? "text-green-600" : totalVariance < 0 ? "text-red-600" : "text-slate-900"}`}>
                                {totalVariance > 0 ? "+" : ""}{totalVariance.toFixed(3)}
                            </p>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4">
                            <h2 className="font-semibold text-slate-900">
                                Physical Inventory Count
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Enter the physically counted quantity for each bin.
                            </p>
                        </div>

                        {view === "reconciliation" && (
                            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                                <p className="font-semibold text-amber-900">
                                    Review physical counts before applying adjustments.
                                </p>

                                <p className="mt-1 text-sm text-amber-800">
                                    {countedItems} of {totalItems} items counted.
                                </p>

                                <button
                                    onClick={reconcileCount}
                                    disabled={
                                        selected.stockCount.status !== "IN_PROGRESS" ||
                                        countedItems !== totalItems ||
                                        totalItems === 0
                                    }
                                    className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Reconcile Inventory
                                </button>
                            </div>
                        )}

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="p-3">Product</th>
                                        <th className="p-3">Bin</th>
                                        <th className="p-3">System</th>
                                        <th className="p-3">Physical count</th>
                                        <th className="p-3">Variance</th>
                                        <th className="p-3">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selected.items.map(item => {
                                        const variance = item.variance === null
                                            ? null
                                            : Number(item.variance);

                                        return (
                                            <tr key={item.id} className="border-b last:border-0">
                                                <td className="p-3">
                                                    <p className="font-semibold">{item.product_name}</p>
                                                    <p className="text-xs text-slate-500">{item.sku}</p>
                                                </td>
                                                <td className="p-3">{item.bin_code}</td>
                                                <td className="p-3 font-medium">
                                                    {Number(item.system_quantity).toFixed(3)}
                                                </td>
                                                <td className="p-3">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.001"
                                                        value={quantities[item.id] ?? ""}
                                                        disabled={
                                                            view !== "counting" ||
                                                            selected.stockCount.status !== "IN_PROGRESS"
                                                        }
                                                        onChange={event => setQuantities(previous => ({
                                                            ...previous,
                                                            [item.id]: event.target.value
                                                        }))}
                                                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 disabled:bg-slate-100"
                                                    />
                                                </td>
                                                <td className="p-3">
                                                    {variance === null ? (
                                                        <span className="text-slate-400">Not counted</span>
                                                    ) : (
                                                        <span className={`font-semibold ${variance > 0 ? "text-green-600" : variance < 0 ? "text-red-600" : "text-slate-600"}`}>
                                                            {variance > 0 ? "+" : ""}{variance.toFixed(3)}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        onClick={() => saveItem(item.id)}
                                                        disabled={
                                                            view !== "counting" ||
                                                            saving === item.id ||
                                                            selected.stockCount.status !== "IN_PROGRESS"
                                                        }
                                                        className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                    >
                                                        {saving === item.id ? "Saving..." : "Save"}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}
