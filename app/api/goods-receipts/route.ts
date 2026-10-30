
import { NextResponse } from "next/server";
import { getPool, dbErrorMessage } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const client = await getPool().connect();

    try {
        const body = await request.json();

        const purchaseOrderId = Number(body.purchaseOrderId);
        const binId = String(body.binId ?? "").trim();
        const receiptReference = String(body.receiptReference ?? "").trim();
        const notes = String(body.notes ?? "").trim() || null;
        const items = body.items;

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (!Number.isSafeInteger(purchaseOrderId) || purchaseOrderId <= 0) {
            return NextResponse.json(
                { error: "A valid purchase order is required." },
                { status: 400 }
            );
        }

        if (!uuidPattern.test(binId)) {
            return NextResponse.json(
                { error: "Select a valid destination bin." },
                { status: 400 }
            );
        }

        if (!/^[A-Za-z0-9_-]{3,40}$/.test(receiptReference)) {
            return NextResponse.json(
                { error: "Enter a valid receipt reference (3–40 letters, numbers, hyphens or underscores)." },
                { status: 400 }
            );
        }

        if (!Array.isArray(items) || items.length === 0) {
            return NextResponse.json(
                { error: "Add at least one received item." },
                { status: 400 }
            );
        }

        const parsedItems = items.map((item: Record<string, unknown>) => ({
            itemId: Number(item.itemId),
            quantity: Number(item.quantity),
        }));

        if (
            parsedItems.some(
                (item) =>
                    !Number.isSafeInteger(item.itemId) ||
                    item.itemId <= 0 ||
                    !Number.isSafeInteger(item.quantity) ||
                    item.quantity <= 0
            )
        ) {
            return NextResponse.json(
                { error: "Each item must have a valid item ID and a whole received quantity greater than zero." },
                { status: 400 }
            );
        }

        const itemIds = parsedItems.map((item) => item.itemId);

        if (new Set(itemIds).size !== itemIds.length) {
            return NextResponse.json(
                { error: "An item can only appear once in a receipt." },
                { status: 400 }
            );
        }

        await client.query("BEGIN");

        // Lock the purchase order to prevent concurrent receipts.
        const orderResult = await client.query(
            `SELECT id, po_number, status
             FROM purchase_orders
             WHERE id = $1
             FOR UPDATE`,
            [purchaseOrderId]
        );

        if (orderResult.rowCount === 0) {
            throw new Error("Purchase order not found.");
        }

        const order = orderResult.rows[0];

        if (!["ORDERED", "PARTIALLY_RECEIVED"].includes(order.status)) {
            throw new Error(
                "Only ORDERED or PARTIALLY_RECEIVED purchase orders can receive goods."
            );
        }

        // Verify that the destination bin and its warehouse are active.
        const binResult = await client.query(
            `SELECT b.id, b.warehouse_id
             FROM bins b
             JOIN warehouses w ON w.id = b.warehouse_id
             WHERE b.id = $1
               AND b.is_active = TRUE
               AND w.is_active = TRUE
             FOR UPDATE OF b`,
            [binId]
        );

        if (binResult.rowCount === 0) {
            throw new Error("Destination bin not found or inactive.");
        }

        const destination = binResult.rows[0];

        // Lock the selected purchase-order items and their products.
        const itemResult = await client.query<{
            id: number | string;
            product_id: string;
            quantity_ordered: number;
            quantity_received: number;
            is_active: boolean;
        }>(
            `SELECT
                poi.id,
                poi.product_id,
                poi.quantity_ordered,
                poi.quantity_received,
                p.is_active
             FROM purchase_order_items poi
             JOIN products p ON p.id = poi.product_id
             WHERE poi.purchase_order_id = $1
               AND poi.id = ANY($2::bigint[])
             FOR UPDATE OF poi, p`,
            [purchaseOrderId, itemIds]
        );

        if (itemResult.rowCount !== parsedItems.length) {
            throw new Error(
                "One or more selected items do not belong to this purchase order."
            );
        }

        const receiptLines: {
            itemId: number;
            productId: string;
            quantity: number;
        }[] = [];

        for (const requested of parsedItems) {
            const dbItem = itemResult.rows.find(
                (row: {
                    id: number | string;
                    product_id: string;
                    quantity_ordered: number;
                    quantity_received: number;
                    is_active: boolean;
                }) => Number(row.id) === requested.itemId
            );
            if (!dbItem) {
                throw new Error("Purchase order item not found.");
            }

            if (!dbItem.is_active) {
                throw new Error("A selected product is inactive.");
            }

            const remaining =
                Number(dbItem.quantity_ordered) -
                Number(dbItem.quantity_received);

            if (requested.quantity > remaining) {
                throw new Error(
                    `Cannot receive ${requested.quantity} units. Only ${remaining} units remain for item ${requested.itemId}.`
                );
            }

            receiptLines.push({
                itemId: requested.itemId,
                productId: dbItem.product_id,
                quantity: requested.quantity,
            });
        }

        // Process every receipt line.
        for (let index = 0; index < receiptLines.length; index++) {
            const line = receiptLines[index];

            // Add stock to the selected warehouse and bin.
            await client.query(
                `INSERT INTO inventory
                    (product_id, warehouse_id, bin_id, quantity)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (product_id, warehouse_id, bin_id)
                 DO UPDATE SET
                    quantity = inventory.quantity + EXCLUDED.quantity,
                    updated_at = NOW()`,
                [
                    line.productId,
                    destination.warehouse_id,
                    destination.id,
                    line.quantity,
                ]
            );

            // Update the received quantity on the PO item.
            await client.query(
                `UPDATE purchase_order_items
                 SET quantity_received = quantity_received + $1
                 WHERE id = $2
                   AND purchase_order_id = $3`,
                [line.quantity, line.itemId, purchaseOrderId]
            );

            // Insert an auditable stock receipt.
            await client.query(
                `INSERT INTO stock_transactions
                    (
                        reference_code,
                        transaction_type,
                        product_id,
                        quantity,
                        to_warehouse_id,
                        to_bin_id,
                        reason,
                        notes
                    )
                 VALUES ($1, 'RECEIPT', $2, $3, $4, $5, $6, $7)`,
                [
                    `${receiptReference}-${index + 1}`,
                    line.productId,
                    line.quantity,
                    destination.warehouse_id,
                    destination.id,
                    "Purchase order receipt",
                    `PO: ${order.po_number}${notes ? ` | ${notes}` : ""}`,
                ]
            );
        }

        // Determine whether the order is partially or fully received.
        const statusResult = await client.query(
            `SELECT BOOL_AND(quantity_received >= quantity_ordered) AS all_received
             FROM purchase_order_items
             WHERE purchase_order_id = $1`,
            [purchaseOrderId]
        );

        const newStatus = statusResult.rows[0].all_received
            ? "RECEIVED"
            : "PARTIALLY_RECEIVED";

        await client.query(
            `UPDATE purchase_orders
             SET status = $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [newStatus, purchaseOrderId]
        );

        await client.query("COMMIT");

        return NextResponse.json(
            {
                ok: true,
                receiptReference,
                purchaseOrderNumber: order.po_number,
                status: newStatus,
                receivedItems: receiptLines.length,
                message: "Goods received and inventory updated successfully.",
            },
            { status: 201 }
        );
    } catch (error: unknown) {
        await client.query("ROLLBACK").catch(() => { });

        const message =
            error instanceof Error ? error.message : dbErrorMessage(error);

        const code =
            typeof error === "object" &&
                error !== null &&
                "code" in error
                ? String(error.code)
                : "";

        const status =
            code === "23505" ? 409 :
                code === "23503" ? 400 :
                    message.includes("not found") ||
                        message.includes("inactive") ||
                        message.includes("Only ") ||
                        message.includes("Cannot receive") ||
                        message.includes("do not belong") ? 400 :
                        503;

        return NextResponse.json(
            {
                error: code === "23505"
                    ? "This receipt reference has already been used."
                    : message
            },
            { status }
        );
    } finally {
        client.release();
    }
}
