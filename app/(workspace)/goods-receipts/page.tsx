
"use client";

import { useEffect, useState, type FormEvent } from "react";

type PurchaseOrderItem = {
    id: number | string;
    productId: string;
    sku: string;
    productName: string;
    quantityOrdered: number;
    quantityReceived: number;
    unitCost: number | string;
};

type PurchaseOrder = {
    id: number | string;
    poNumber: string;
    supplierName: string;
    status: string;
    items: PurchaseOrderItem[];
};

type Bin = {
    id: string;
    code: string;
    description: string | null;
    warehouseId: string;
    warehouseName: string;
};

export default function GoodsReceiptsPage() {
    const [orders, setOrders] = useState<PurchaseOrder[]>([]);
    const [bins, setBins] = useState<Bin[]>([]);
    const [selectedOrderId, setSelectedOrderId] = useState("");
    const [selectedBinId, setSelectedBinId] = useState("");
    const [quantities, setQuantities] = useState<Record<string, string>>({});
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            setError("");

            try {
                const [ordersResponse, binsResponse] = await Promise.all([
                    fetch("/api/purchase-orders"),
                    fetch("/api/bins"),
                ]);

                const [ordersData, binsData] = await Promise.all([
                    ordersResponse.json(),
                    binsResponse.json(),
                ]);

                if (!ordersResponse.ok) {
                    throw new Error(
                        ordersData.error || "Could not load purchase orders."
                    );
                }

                if (!binsResponse.ok) {
                    throw new Error(
                        binsData.error || "Could not load warehouse bins."
                    );
                }

                const allOrders: PurchaseOrder[] =
                    ordersData.purchaseOrders ?? [];

                const eligibleOrders = allOrders.filter(
                    (order) =>
                        order.status === "ORDERED" ||
                        order.status === "PARTIALLY_RECEIVED"
                );

                const activeBins: Bin[] = Array.isArray(binsData)
                    ? binsData
                    : [];

                setOrders(eligibleOrders);
                setBins(activeBins);

                if (eligibleOrders.length > 0) {
                    setSelectedOrderId(String(eligibleOrders[0].id));
                }

                const receivingBin = activeBins.find(
                    (bin) => bin.code.toUpperCase() === "RECEIVING"
                );

                if (receivingBin) {
                    setSelectedBinId(receivingBin.id);
                } else if (activeBins.length > 0) {
                    setSelectedBinId(activeBins[0].id);
                }
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Could not load receiving data."
                );
            } finally {
                setLoading(false);
            }
        }

        void loadData();
    }, []);

    const selectedOrder = orders.find(
        (order) => String(order.id) === selectedOrderId
    );

    const remainingQuantity = (item: PurchaseOrderItem) =>
        Number(item.quantityOrdered) - Number(item.quantityReceived);

    function updateQuantity(itemId: number | string, value: string) {
        setQuantities((current) => ({
            ...current,
            [String(itemId)]: value,
        }));
    }

    async function submitReceipt(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!selectedOrder) {
            setError("Select a purchase order.");
            return;
        }

        if (!selectedBinId) {
            setError("Select a destination bin.");
            return;
        }

        const receivedItems = selectedOrder.items
            .map((item) => ({
                itemId: Number(item.id),
                quantity: Number(quantities[String(item.id)] || 0),
                remaining: remainingQuantity(item),
            }))
            .filter((item) => item.quantity > 0);

        if (receivedItems.length === 0) {
            setError("Enter a received quantity for at least one product.");
            return;
        }

        const invalidItem = receivedItems.find(
            (item) =>
                !Number.isSafeInteger(item.quantity) ||
                item.quantity <= 0 ||
                item.quantity > item.remaining
        );

        if (invalidItem) {
            setError(
                "Each received quantity must be a whole number and cannot exceed the remaining ordered quantity."
            );
            return;
        }

        setSaving(true);

        try {
            const receiptReference = `GR-${Date.now()}`;

            const response = await fetch("/api/goods-receipts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    purchaseOrderId: Number(selectedOrder.id),
                    binId: selectedBinId,
                    receiptReference,
                    notes: notes.trim() || null,
                    items: receivedItems.map((item) => ({
                        itemId: item.itemId,
                        quantity: item.quantity,
                    })),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Could not record the goods receipt."
                );
            }

            setSuccess(
                `Receipt ${data.receiptReference} saved successfully. Purchase order status: ${data.status}.`
            );

            setQuantities({});
            setNotes("");

            const ordersResponse = await fetch("/api/purchase-orders");
            const ordersData = await ordersResponse.json();

            if (ordersResponse.ok) {
                const updatedOrders: PurchaseOrder[] =
                    ordersData.purchaseOrders ?? [];

                setOrders(
                    updatedOrders.filter(
                        (order) =>
                            order.status === "ORDERED" ||
                            order.status === "PARTIALLY_RECEIVED"
                    )
                );

                const updatedOrder = updatedOrders.find(
                    (order) =>
                        String(order.id) === String(selectedOrder.id)
                );

                if (updatedOrder?.status === "RECEIVED") {
                    setSelectedOrderId("");
                }
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not record the goods receipt."
            );
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
                Loading goods receiving data...
            </div>
        );
    }

    return (
        <div className="ops-page space-y-6">
            <div>
                <p className="text-sm text-gray-500">Warehouse operations</p>
                <h1 className="text-3xl font-bold tracking-tight">
                    Goods Receiving
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Record supplier deliveries and update warehouse inventory.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                    {error}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
                >
                    {success}
                </div>
            )}

            {orders.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white p-10 text-center">
                    <h2 className="font-semibold">
                        No orders awaiting delivery
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Mark a draft purchase order as ordered before receiving
                        its goods.
                    </p>
                </div>
            ) : (
                <form
                    onSubmit={submitReceipt}
                    className="space-y-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                    <div>
                        <h2 className="text-xl font-semibold">
                            Record supplier delivery
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Select the purchase order and enter the quantities
                            that physically arrived.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-1 text-sm font-medium">
                            Purchase order *
                            <select
                                required
                                value={selectedOrderId}
                                onChange={(event) => {
                                    setSelectedOrderId(event.target.value);
                                    setQuantities({});
                                    setError("");
                                    setSuccess("");
                                }}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                            >
                                <option value="">Select purchase order</option>
                                {orders.map((order) => (
                                    <option
                                        key={order.id}
                                        value={String(order.id)}
                                    >
                                        {order.poNumber} — {order.supplierName}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="space-y-1 text-sm font-medium">
                            Destination bin *
                            <select
                                required
                                value={selectedBinId}
                                onChange={(event) =>
                                    setSelectedBinId(event.target.value)
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                            >
                                <option value="">Select destination bin</option>
                                {bins.map((bin) => (
                                    <option key={bin.id} value={bin.id}>
                                        {bin.warehouseName} — {bin.code}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {selectedOrder && (
                        <>
                            <div className="rounded-lg bg-gray-50 p-4">
                                <p className="text-sm text-gray-500">
                                    Selected supplier
                                </p>
                                <p className="font-semibold">
                                    {selectedOrder.supplierName}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    {selectedOrder.poNumber} ·{" "}
                                    {selectedOrder.status}
                                </p>
                            </div>

                            <div className="space-y-3">
                                <h3 className="font-semibold">
                                    Products in this order
                                </h3>

                                {selectedOrder.items.map((item) => {
                                    const remaining = remainingQuantity(item);

                                    return (
                                        <div
                                            key={item.id}
                                            className="grid gap-3 rounded-lg border border-gray-200 p-4 sm:grid-cols-5 sm:items-center"
                                        >
                                            <div className="sm:col-span-2">
                                                <p className="font-semibold">
                                                    {item.productName}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    SKU: {item.sku}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    Ordered
                                                </p>
                                                <p className="font-medium">
                                                    {item.quantityOrdered}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    Already received
                                                </p>
                                                <p className="font-medium">
                                                    {item.quantityReceived}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    Remaining: {remaining}
                                                </p>
                                            </div>

                                            <label className="space-y-1 text-sm">
                                                Received now
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={remaining}
                                                    step="1"
                                                    value={
                                                        quantities[String(item.id)] ??
                                                        ""
                                                    }
                                                    onChange={(event) =>
                                                        updateQuantity(
                                                            item.id,
                                                            event.target.value
                                                        )
                                                    }
                                                    disabled={remaining <= 0}
                                                    placeholder="0"
                                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-100"
                                                />
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    <label className="block space-y-1 text-sm font-medium">
                        Receipt notes
                        <textarea
                            value={notes}
                            onChange={(event) => setNotes(event.target.value)}
                            rows={3}
                            placeholder="Optional delivery notes..."
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                        />
                    </label>

                    <div className="flex flex-col justify-between gap-3 border-t pt-4 sm:flex-row sm:items-center">
                        <p className="text-sm text-gray-500">
                            Stock will update only after the receipt is saved.
                        </p>

                        <button
                            type="submit"
                            disabled={
                                saving ||
                                !selectedOrder ||
                                !selectedBinId ||
                                bins.length === 0
                            }
                            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? "Saving receipt..." : "Confirm goods receipt"}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
