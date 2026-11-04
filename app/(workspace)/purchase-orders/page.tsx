
"use client";

import { useCallback, useEffect, useState } from "react";

type Supplier = {
    id: number;
    supplierCode: string;
    name: string;
};

type Product = {
    id: string;
    sku: string;
    name: string;
    unit: string;
    onHand: number;
    isActive: boolean;
};

type PurchaseOrderItem = {
    productId: string;
    quantity: number;
    unitCost: string;
};

type PurchaseOrder = {
    id: number;
    poNumber: string;
    supplierName: string;
    status: string;
    orderDate: string;
    expectedDate: string | null;
    notes: string | null;
    items: {
        productId: string;
        sku: string;
        productName: string;
        quantityOrdered: number;
        quantityReceived: number;
        unitCost: string;
    }[];
};

export default function PurchaseOrdersPage() {
    const [orders, setOrders] = useState<PurchaseOrder[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");

    const [poNumber, setPoNumber] = useState("");
    const [supplierId, setSupplierId] = useState("");
    const [expectedDate, setExpectedDate] = useState("");
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState<PurchaseOrderItem[]>([
        { productId: "", quantity: 1, unitCost: "0" },
    ]);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [ordersResponse, suppliersResponse, productsResponse] =
                await Promise.all([
                    fetch("/api/purchase-orders"),
                    fetch("/api/suppliers"),
                    fetch("/api/products"),
                ]);

            const [ordersData, suppliersData, productsData] = await Promise.all([
                ordersResponse.json(),
                suppliersResponse.json(),
                productsResponse.json(),
            ]);

            if (!ordersResponse.ok) {
                throw new Error(ordersData.error || "Could not load purchase orders.");
            }
            if (!suppliersResponse.ok) {
                throw new Error(suppliersData.error || "Could not load suppliers.");
            }
            if (!productsResponse.ok) {
                throw new Error(productsData.error || "Could not load products.");
            }

            setOrders(
                Array.isArray(ordersData)
                    ? ordersData
                    : ordersData.purchaseOrders ?? ordersData.orders ?? [],
            );
            setSuppliers(
                Array.isArray(suppliersData)
                    ? suppliersData
                    : suppliersData.suppliers ?? [],
            );
            setProducts(
                Array.isArray(productsData)
                    ? productsData
                    : productsData.products ?? [],
            );
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong loading data.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    function resetForm() {
        setPoNumber("");
        setSupplierId("");
        setExpectedDate("");
        setNotes("");
        setItems([{ productId: "", quantity: 1, unitCost: "0" }]);
        setError("");
        setSuccess("");
    }

    function updateItem(
        index: number,
        field: keyof PurchaseOrderItem,
        value: string | number,
    ) {
        setItems((current) =>
            current.map((item, i) =>
                i === index ? { ...item, [field]: value } : item,
            ),
        );
    }

    function addItem() {
        setItems((current) => [
            ...current,
            { productId: "", quantity: 1, unitCost: "0" },
        ]);
    }

    function removeItem(index: number) {
        setItems((current) => current.filter((_, i) => i !== index));
    }

    async function createOrder(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!supplierId) {
            setError("Please select a supplier.");
            return;
        }

        if (items.some((item) => !item.productId)) {
            setError("Please select a product for every item.");
            return;
        }

        if (new Set(items.map((item) => item.productId)).size !== items.length) {
            setError("A product can only appear once per purchase order.");
            return;
        }



        const invalidItemIndex = items.findIndex((item) => {
            const quantity = Number(item.quantity);
            const cost = Number(item.unitCost);

            return (
                !item.productId ||
                !Number.isInteger(quantity) ||
                quantity <= 0 ||
                item.unitCost.trim() === "" ||
                !Number.isFinite(cost) ||
                cost < 0 ||
                !/^\d+(\.\d{1,2})?$/.test(item.unitCost.trim())
            );
        });

        if (invalidItemIndex !== -1) {
            const item = items[invalidItemIndex];

            setError(
                `Item ${invalidItemIndex + 1} is invalid. Product selected: ${item.productId ? "Yes" : "No"
                }; quantity: "${item.quantity}"; unit cost: "${item.unitCost}".`,
            );
            return;
        }


        setSaving(true);

        try {
            const response = await fetch("/api/purchase-orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    poNumber: poNumber.trim(),
                    supplierId: Number(supplierId),
                    expectedDate: expectedDate || null,
                    notes: notes.trim() || null,
                    items: items.map((item) => ({
                        productId: item.productId,
                        quantity: Number(item.quantity),
                        unitCost: Number(item.unitCost),
                    })),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not create purchase order.");
            }

            setSuccess(`Purchase order ${poNumber.trim()} created successfully.`);
            resetForm();
            setShowForm(false);
            await loadData();
            setSuccess(`Purchase order ${poNumber.trim()} created successfully.`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not create purchase order.",
            );
        } finally {
            setSaving(false);
        }
    }


    async function markAsOrdered(order: PurchaseOrder) {
        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const response = await fetch("/api/purchase-orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: order.id }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not mark purchase order as ordered.");
            }

            await loadData();
            setSuccess(`Purchase order ${order.poNumber} marked as ORDERED.`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not update purchase order."
            );
        } finally {
            setSaving(false);
        }
    }

    const filteredOrders = orders.filter((order) =>
        [
            order.poNumber,
            order.supplierName,
            order.status,
        ].some((value) =>
            String(value ?? "").toLowerCase().includes(search.toLowerCase()),
        ),
    );

    const activeProducts = products.filter((product) => product.isActive);

    function money(value: string | number) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(value) || 0);
    }

    return (
        <div className="ops-page space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm text-gray-500">Procurement</p>
                    <h1 className="text-3xl font-bold tracking-tight">Purchase Orders</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Create orders for suppliers and track incoming stock.
                    </p>
                </div>

                <button
                    onClick={() => {
                        resetForm();
                        setShowForm((current) => !current);
                    }}
                    className="rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
                >
                    {showForm ? "Close form" : "+ Create purchase order"}
                </button>
            </div>

            {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    {success}
                </div>
            )}

            {showForm && (
                <form
                    onSubmit={createOrder}
                    className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                    <h2 className="text-xl font-semibold">New purchase order</h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-1 text-sm font-medium">
                            PO number *
                            <input
                                required
                                value={poNumber}
                                onChange={(e) => setPoNumber(e.target.value)}
                                placeholder="PO-2026-001"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                            />
                        </label>

                        <label className="space-y-1 text-sm font-medium">
                            Supplier *
                            <select
                                required
                                value={supplierId}
                                onChange={(e) => setSupplierId(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal"
                            >
                                <option value="">Select supplier</option>
                                {suppliers.map((supplier) => (
                                    <option key={supplier.id} value={supplier.id}>
                                        {supplier.supplierCode} — {supplier.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="space-y-1 text-sm font-medium">
                            Expected delivery
                            <input
                                type="date"
                                value={expectedDate}
                                onChange={(e) => setExpectedDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                            />
                        </label>

                        <label className="space-y-1 text-sm font-medium">
                            Notes
                            <input
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Optional instructions"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                            />
                        </label>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold">Order items</h3>
                            <button
                                type="button"
                                onClick={addItem}
                                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
                            >
                                + Add item
                            </button>
                        </div>

                        {items.map((item, index) => (
                            <div
                                key={index}
                                className="grid gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-4"
                            >
                                <label className="space-y-1 text-sm sm:col-span-2">
                                    Product *
                                    <select
                                        required
                                        value={item.productId}
                                        onChange={(e) =>
                                            updateItem(index, "productId", e.target.value)
                                        }
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                                    >
                                        <option value="">Select product</option>
                                        {activeProducts.map((product) => (
                                            <option key={product.id} value={product.id}>
                                                {product.sku} — {product.name} (Stock: {product.onHand})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="space-y-1 text-sm">
                                    Quantity *
                                    <input
                                        required
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={item.quantity}
                                        onChange={(e) =>
                                            updateItem(index, "quantity", Number(e.target.value))
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                    />
                                </label>

                                <label className="space-y-1 text-sm">
                                    Unit cost (₹)
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.unitCost}
                                        onChange={(e) =>
                                            updateItem(index, "unitCost", e.target.value)
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                    />
                                </label>

                                <div className="flex items-center justify-between text-sm sm:col-span-4">
                                    <span className="text-gray-600">
                                        Line total:{" "}
                                        <strong>
                                            {money(
                                                Number(item.quantity) * Number(item.unitCost),
                                            )}
                                        </strong>
                                    </span>
                                    {items.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeItem(index)}
                                            className="text-red-600 hover:underline"
                                        >
                                            Remove item
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-col justify-between gap-3 border-t pt-4 sm:flex-row sm:items-center">
                        <p className="text-lg font-semibold">
                            Order total:{" "}
                            {money(
                                items.reduce(
                                    (sum, item) =>
                                        sum + Number(item.quantity) * Number(item.unitCost),
                                    0,
                                ),
                            )}
                        </p>
                        <button
                            type="submit"
                            disabled={saving || suppliers.length === 0 || activeProducts.length === 0}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? "Creating..." : "Create draft order"}
                        </button>
                    </div>

                    {suppliers.length === 0 && (
                        <p className="text-sm text-amber-700">
                            Add a supplier before creating a purchase order.
                        </p>
                    )}
                    {activeProducts.length === 0 && (
                        <p className="text-sm text-amber-700">
                            Add an active product before creating a purchase order.
                        </p>
                    )}
                </form>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-semibold">Order register</h2>
                    <p className="text-sm text-gray-500">
                        {filteredOrders.length} purchase order(s)
                    </p>
                </div>
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search PO, supplier, or status..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 sm:max-w-sm"
                />
            </div>

            {loading ? (
                <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
                    Loading purchase orders...
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white p-10 text-center">
                    <h3 className="font-semibold">No purchase orders found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Create your first draft order to start tracking procurement.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                    <table className="w-full min-w-[800px] text-left text-sm">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-4 py-3 font-medium">PO number</th>
                                <th className="px-4 py-3 font-medium">Supplier</th>
                                <th className="px-4 py-3 font-medium">Order date</th>
                                <th className="px-4 py-3 font-medium">Expected</th>
                                <th className="px-4 py-3 font-medium">Items</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium">Total</th>
                                <th className="px-4 py-3 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredOrders.map((order) => {
                                const total = (order.items ?? []).reduce(
                                    (sum, item) =>
                                        sum +
                                        Number(item.quantityOrdered) * Number(item.unitCost),
                                    0,
                                );

                                return (
                                    <tr key={order.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 font-semibold">{order.poNumber}</td>
                                        <td className="px-4 py-3">{order.supplierName}</td>
                                        <td className="px-4 py-3">
                                            {order.orderDate
                                                ? new Date(order.orderDate).toLocaleDateString("en-IN")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            {order.expectedDate
                                                ? new Date(order.expectedDate).toLocaleDateString("en-IN")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3">{order.items?.length ?? 0}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium">
                                                {order.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-medium">{money(total)}</td>
                                        <td className="px-4 py-3">
                                            {order.status === "DRAFT" && (
                                                <button
                                                    type="button"
                                                    onClick={() => markAsOrdered(order)}
                                                    disabled={saving}
                                                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    Mark as Ordered
                                                </button>
                                            )}

                                            {order.status === "ORDERED" && (
                                                <span className="text-xs font-medium text-green-700">
                                                    Ready for receiving
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
