
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    Truck,
    Plus,
    Trash2,
    CircleAlert,
    CheckCircle2,
} from "lucide-react";

type Product = {
    id: string;
    sku: string;
    name: string;
};

type Location = {
    warehouseId: string;
    warehouseName: string;
    binId: string;
    binCode: string;
    description?: string;
};

type DraftItem = {
    productId: string;
    warehouseId: string;
    binId: string;
    quantity: string;
};

type DispatchItem = {
    id: number;
    productId: string;
    sku: string;
    productName: string;
    warehouseName: string;
    binCode: string;
    quantity: number;
};

type DispatchRecord = {
    id: number | string;
    dispatchNumber: string;
    customerName: string;
    recipientName: string | null;
    recipientPhone: string | null;
    deliveryAddress: string | null;
    status: string;
    notes: string | null;
    dispatchedAt: string | null;
    createdAt: string;
    items: DispatchItem[];
};

export default function DispatchesPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [dispatches, setDispatches] = useState<DispatchRecord[]>([]);

    const [customerName, setCustomerName] = useState("");
    const [recipientName, setRecipientName] = useState("");
    const [recipientPhone, setRecipientPhone] = useState("");
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState<DraftItem[]>([
        { productId: "", warehouseId: "", binId: "", quantity: "1" },
    ]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionId, setActionId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [dispatchResponse, productResponse, locationResponse] =
                await Promise.all([
                    fetch("/api/dispatches"),
                    fetch("/api/products"),
                    fetch("/api/locations"),
                ]);

            const [dispatchData, productData, locationData] =
                await Promise.all([
                    dispatchResponse.json(),
                    productResponse.json(),
                    locationResponse.json(),
                ]);

            if (!dispatchResponse.ok) {
                throw new Error(dispatchData.error || "Could not load dispatches.");
            }

            if (!productResponse.ok) {
                throw new Error(productData.error || "Could not load products.");
            }

            if (!locationResponse.ok) {
                throw new Error(locationData.error || "Could not load warehouse locations.");
            }

            const productList = Array.isArray(productData)
                ? productData
                : productData.products ?? [];

            const locationList = Array.isArray(locationData)
                ? locationData
                : locationData.locations ?? [];

            setDispatches(dispatchData.dispatches ?? []);
            setProducts(productList);
            setLocations(locationList);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not load dispatch data."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    function updateItem(
        index: number,
        field: keyof DraftItem,
        value: string
    ) {
        setItems((current) =>
            current.map((item, i) =>
                i === index ? { ...item, [field]: value } : item
            )
        );
    }

    function addItem() {
        setItems((current) => [
            ...current,
            { productId: "", warehouseId: "", binId: "", quantity: "1" },
        ]);
    }

    function removeItem(index: number) {
        setItems((current) => current.filter((_, i) => i !== index));
    }

    function resetForm() {
        setCustomerName("");
        setRecipientName("");
        setRecipientPhone("");
        setDeliveryAddress("");
        setNotes("");
        setItems([
            { productId: "", warehouseId: "", binId: "", quantity: "1" },
        ]);
    }

    async function createDispatch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!customerName.trim()) {
            setError("Enter the customer name.");
            return;
        }

        const invalidIndex = items.findIndex((item) => {
            const quantity = Number(item.quantity);

            return (
                !item.productId ||
                !item.warehouseId ||
                !item.binId ||
                !Number.isFinite(quantity) ||
                quantity <= 0 ||
                Math.round(quantity * 1000) !== quantity * 1000
            );
        });

        if (invalidIndex !== -1) {
            setError(
                `Please check product, warehouse, bin and quantity in item ${invalidIndex + 1}.`
            );
            return;
        }

        const itemKeys = items.map(
            (item) => `${item.productId}:${item.binId}`
        );

        if (new Set(itemKeys).size !== itemKeys.length) {
            setError("The same product cannot appear twice for the same bin.");
            return;
        }

        setSaving(true);

        try {
            const response = await fetch("/api/dispatches", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customerName: customerName.trim(),
                    recipientName: recipientName.trim(),
                    recipientPhone: recipientPhone.trim(),
                    deliveryAddress: deliveryAddress.trim(),
                    notes: notes.trim(),
                    items: items.map((item) => ({
                        productId: item.productId,
                        warehouseId: item.warehouseId,
                        binId: item.binId,
                        quantity: Number(item.quantity),
                    })),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not create dispatch.");
            }

            setSuccess(
                `Dispatch ${data.dispatch.dispatchNumber} created successfully. It is saved as a draft.`
            );

            resetForm();
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not create dispatch."
            );
        } finally {
            setSaving(false);
        }
    }

    async function updateDispatch(
        id: number | string,
        action: "CONFIRM" | "CANCEL"
    ) {
        const message =
            action === "CONFIRM"
                ? "Confirm this dispatch? Inventory will be deducted from the selected bins."
                : "Cancel this draft dispatch? Inventory will not be changed.";

        if (!window.confirm(message)) return;

        setError("");
        setSuccess("");
        setActionId(String(id));

        try {
            const response = await fetch("/api/dispatches", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, action }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not update dispatch.");
            }

            setSuccess(data.message || "Dispatch updated successfully.");
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not update dispatch."
            );
        } finally {
            setActionId(null);
        }
    }

    const draftCount = dispatches.filter(
        (dispatch) => dispatch.status === "DRAFT"
    ).length;

    const dispatchedCount = dispatches.filter(
        (dispatch) => dispatch.status === "DISPATCHED"
    ).length;

    return (
        <div className="ops-page space-y-6">
            <div className="page-heading">
                <div>
                    <div className="eyebrow">OUTBOUND OPERATIONS</div>
                    <h1>Dispatch Management</h1>
                    <p className="page-subtitle">
                        Prepare customer orders and record outgoing warehouse stock.
                    </p>
                </div>
            </div>

            {error && (
                <div className="notice notice-warning" role="alert">
                    <CircleAlert size={18} />
                    <div>
                        <strong>Action needs attention</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            {success && (
                <div className="notice notice-success" role="status">
                    <CheckCircle2 size={18} />
                    <div>
                        <strong>Success</strong>
                        <p>{success}</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="panel p-4">
                    <p className="text-sm text-gray-500">Total dispatches</p>
                    <h2 className="mt-1 text-2xl font-bold">{dispatches.length}</h2>
                </div>
                <div className="panel p-4">
                    <p className="text-sm text-gray-500">Draft dispatches</p>
                    <h2 className="mt-1 text-2xl font-bold">{draftCount}</h2>
                </div>
                <div className="panel p-4">
                    <p className="text-sm text-gray-500">Completed dispatches</p>
                    <h2 className="mt-1 text-2xl font-bold">{dispatchedCount}</h2>
                </div>
            </div>

            <section className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Create customer dispatch</h2>
                        <p>
                            Add customer details and select the exact bins from which stock will be issued.
                        </p>
                    </div>
                </div>

                <form onSubmit={createDispatch} className="space-y-5 p-5">
                    <div className="form-grid">
                        <label className="full-field">
                            Customer name *
                            <input
                                required
                                maxLength={150}
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Enter customer or company name"
                            />
                        </label>

                        <label>
                            Recipient name
                            <input
                                value={recipientName}
                                onChange={(e) => setRecipientName(e.target.value)}
                                placeholder="Person receiving the goods"
                            />
                        </label>

                        <label>
                            Recipient phone
                            <input
                                value={recipientPhone}
                                onChange={(e) => setRecipientPhone(e.target.value)}
                                placeholder="Contact number"
                            />
                        </label>

                        <label className="full-field">
                            Delivery address
                            <textarea
                                rows={2}
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="Enter delivery address"
                            />
                        </label>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold">Products to dispatch</h3>
                        <button
                            type="button"
                            onClick={addItem}
                            className="btn btn-secondary"
                        >
                            <Plus size={16} /> Add product
                        </button>
                    </div>

                    {items.map((item, index) => {
                        const availableLocations = locations.filter(
                            (location) =>
                                !item.warehouseId ||
                                location.warehouseId === item.warehouseId
                        );

                        return (
                            <div
                                key={index}
                                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <strong className="text-sm">
                                        Dispatch item {index + 1}
                                    </strong>

                                    {items.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeItem(index)}
                                            className="text-sm text-red-600 hover:underline"
                                        >
                                            <Trash2 size={15} className="inline" /> Remove
                                        </button>
                                    )}
                                </div>

                                <div className="form-grid">
                                    <label className="full-field">
                                        Product *
                                        <select
                                            required
                                            value={item.productId}
                                            onChange={(e) =>
                                                updateItem(index, "productId", e.target.value)
                                            }
                                        >
                                            <option value="">Select product</option>
                                            {products.map((product) => (
                                                <option key={product.id} value={product.id}>
                                                    {product.sku} — {product.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Warehouse *
                                        <select
                                            required
                                            value={item.warehouseId}
                                            onChange={(e) => {
                                                updateItem(index, "warehouseId", e.target.value);
                                                updateItem(index, "binId", "");
                                            }}
                                        >
                                            <option value="">Select warehouse</option>
                                            {Array.from(
                                                new Map(
                                                    locations.map((location) => [
                                                        location.warehouseId,
                                                        location.warehouseName,
                                                    ])
                                                ).entries()
                                            ).map(([id, name]) => (
                                                <option key={id} value={id}>
                                                    {name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Source bin *
                                        <select
                                            required
                                            value={item.binId}
                                            onChange={(e) =>
                                                updateItem(index, "binId", e.target.value)
                                            }
                                            disabled={!item.warehouseId}
                                        >
                                            <option value="">Select source bin</option>
                                            {availableLocations.map((location) => (
                                                <option key={location.binId} value={location.binId}>
                                                    {location.binCode}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Quantity *
                                        <input
                                            required
                                            type="number"
                                            min="0.001"
                                            step="0.001"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                updateItem(index, "quantity", e.target.value)
                                            }
                                        />
                                    </label>
                                </div>
                            </div>
                        );
                    })}

                    <label className="block">
                        Dispatch notes
                        <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Optional order reference or delivery instructions"
                        />
                    </label>

                    <div className="form-actions">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving || !products.length || !locations.length}
                        >
                            <Truck size={16} />
                            {saving ? "Creating dispatch..." : "Create draft dispatch"}
                        </button>
                    </div>

                    {products.length === 0 && (
                        <p className="text-sm text-amber-700">
                            Add an active product before creating a dispatch.
                        </p>
                    )}

                    {locations.length === 0 && (
                        <p className="text-sm text-amber-700">
                            Create an active warehouse bin before creating a dispatch.
                        </p>
                    )}
                </form>
            </section>

            <section className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Dispatch register</h2>
                        <p>Review, confirm or cancel outgoing orders.</p>
                    </div>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-gray-500">
                        Loading dispatches...
                    </div>
                ) : dispatches.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                        <Truck size={30} className="mx-auto mb-2" />
                        <p className="font-semibold">No dispatches yet</p>
                        <p className="text-sm">
                            Create your first customer dispatch above.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="px-4 py-3">Dispatch number</th>
                                    <th className="px-4 py-3">Customer</th>
                                    <th className="px-4 py-3">Items</th>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {dispatches.map((dispatch) => (
                                    <tr key={dispatch.id}>
                                        <td className="px-4 py-3 font-semibold">
                                            {dispatch.dispatchNumber}
                                        </td>
                                        <td className="px-4 py-3">
                                            {dispatch.customerName}
                                            {dispatch.recipientName && (
                                                <p className="text-xs text-gray-500">
                                                    Recipient: {dispatch.recipientName}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {(dispatch.items ?? []).length} line(s)
                                            <p className="text-xs text-gray-500">
                                                Total quantity: {(dispatch.items ?? []).reduce(
                                                    (total, item) => total + Number(item.quantity),
                                                    0
                                                )}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            {dispatch.createdAt
                                                ? new Date(dispatch.createdAt).toLocaleDateString("en-IN")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium">
                                                {dispatch.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {dispatch.status === "DRAFT" ? (
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={actionId === String(dispatch.id)}
                                                        onClick={() =>
                                                            void updateDispatch(dispatch.id, "CONFIRM")
                                                        }
                                                        className="btn btn-primary"
                                                    >
                                                        Confirm
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={actionId === String(dispatch.id)}
                                                        onClick={() =>
                                                            void updateDispatch(dispatch.id, "CANCEL")
                                                        }
                                                        className="btn btn-secondary"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
