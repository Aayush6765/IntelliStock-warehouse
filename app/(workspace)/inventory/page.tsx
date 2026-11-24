
"use client";

import { useEffect, useState } from "react";
import { Boxes, CircleAlert, Search } from "lucide-react";

type Row = {
    id: string;
    productId: string;
    warehouseId: string;
    sku: string;
    productName: string;
    category: string | null;
    unit: string;
    quantity: number;
    reorderLevel: number;
    warehouseName: string;
    binCode: string;
};

export default function InventoryPage() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    useEffect(() => {
        (async () => {
            try {
                const r = await fetch("/api/inventory", {
                    cache: "no-store",
                });

                const j = await r.json();

                if (!r.ok) throw Error(j.error);

                setRows(j);
            } catch (e) {
                setError(
                    e instanceof Error
                        ? e.message
                        : "Unable to load inventory"
                );
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    // Calculate total product stock in each warehouse.
    const warehouseTotals = new Map<string, number>();

    rows.forEach((row) => {
        const key = `${row.productId}:${row.warehouseId}`;

        warehouseTotals.set(
            key,
            (warehouseTotals.get(key) || 0) + Number(row.quantity)
        );
    });

    const filtered = rows.filter((x) =>
        `${x.sku} ${x.productName} ${x.binCode} ${x.warehouseName}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <>
            <div className="page-heading">
                <div>
                    <div className="eyebrow">STORAGE CONTROL</div>

                    <h1>Inventory & bins</h1>

                    <p className="page-subtitle">
                        Find quantities by product, warehouse and
                        exact bin location.
                    </p>
                </div>

                <div className="heading-actions">
                    <span className="read-only-tag">
                        <Boxes size={15} /> Live bin balances
                    </span>
                </div>
            </div>

            {error && (
                <div className="notice notice-warning">
                    <CircleAlert size={18} />

                    <div>
                        <strong>Inventory unavailable</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            <section className="panel data-panel">
                <div className="list-toolbar">
                    <div>
                        <h2>
                            Bin-level inventory{" "}
                            <span className="count-chip">
                                {rows.length}
                            </span>
                        </h2>

                        <p>
                            Bin quantities with warehouse-level
                            stock status.
                        </p>
                    </div>

                    <label className="table-search">
                        <Search size={16} />

                        <input
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Search product, bin, warehouse"
                        />
                    </label>
                </div>

                {loading ? (
                    <div className="loading-row">
                        Loading inventory...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="empty-state compact">
                        <div className="empty-illustration">
                            <Boxes size={24} />
                        </div>

                        <h3>
                            {rows.length
                                ? "No matching inventory"
                                : "No stock balances yet"}
                        </h3>

                        <p>
                            {rows.length
                                ? "Try another search."
                                : "Create products, then record receipts to populate warehouse bin balances."}
                        </p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>PRODUCT</th>
                                    <th>WAREHOUSE</th>
                                    <th>BIN LOCATION</th>
                                    <th>BIN STOCK</th>
                                    <th>WAREHOUSE STOCK</th>
                                    <th>REORDER LEVEL</th>
                                    <th>WAREHOUSE STATUS</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtered.map((x) => {
                                    const key =
                                        `${x.productId}:${x.warehouseId}`;

                                    const totalStock =
                                        warehouseTotals.get(key) || 0;

                                    const lowStock =
                                        totalStock <= x.reorderLevel;

                                    return (
                                        <tr key={x.id}>
                                            <td>
                                                <div className="product-cell">
                                                    <span className="table-product-icon">
                                                        <Boxes size={16} />
                                                    </span>

                                                    <span>
                                                        <strong>
                                                            {x.productName}
                                                        </strong>

                                                        <small>
                                                            {x.sku}
                                                        </small>
                                                    </span>
                                                </div>
                                            </td>

                                            <td>{x.warehouseName}</td>

                                            <td>
                                                <span className="bin-code">
                                                    {x.binCode}
                                                </span>
                                            </td>

                                            <td>
                                                <strong>{x.quantity}</strong>{" "}
                                                <span className="unit-muted">
                                                    {x.unit}
                                                </span>
                                            </td>

                                            <td>
                                                <strong>{totalStock}</strong>{" "}
                                                <span className="unit-muted">
                                                    {x.unit}
                                                </span>
                                            </td>

                                            <td>{x.reorderLevel}</td>

                                            <td>
                                                {totalStock <= 0 ? (
                                                    <span className="type-pill issue">
                                                        Out of stock
                                                    </span>
                                                ) : lowStock ? (
                                                    <span className="type-pill issue">
                                                        Low stock
                                                    </span>
                                                ) : (
                                                    <span className="type-pill receipt">
                                                        In stock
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
            </section>
        </>
    );
}
