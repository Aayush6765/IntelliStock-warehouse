
import { NextResponse } from "next/server";
import { getPool, dbErrorMessage } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const client = await getPool().connect();

    try {
        const body = await request.json();
        const countId = Number(body.countId);

        if (!Number.isSafeInteger(countId) || countId <= 0) {
            return NextResponse.json(
                { error: "A valid stock-count ID is required." },
                { status: 400 }
            );
        }

        await client.query("BEGIN");

        // Lock the stock-count session.
        const countResult = await client.query(
            `SELECT id, count_number, warehouse_id, status
             FROM stock_counts
             WHERE id = $1
             FOR UPDATE`,
            [countId]
        );

        if (countResult.rowCount === 0) {
            throw new Error("Stock-count session not found.");
        }

        const stockCount = countResult.rows[0];

        if (stockCount.status !== "IN_PROGRESS") {
            throw new Error("Only IN_PROGRESS stock counts can be reconciled.");
        }

        // Lock all count items in a consistent order.
        const itemsResult = await client.query(
            `SELECT
                sci.id,
                sci.product_id,
                sci.bin_id,
                sci.system_quantity,
                sci.counted_quantity,
                b.warehouse_id
             FROM stock_count_items sci
             JOIN bins b ON b.id = sci.bin_id
             WHERE sci.stock_count_id = $1
             ORDER BY sci.id
             FOR UPDATE OF sci`,
            [countId]
        );

        const items = itemsResult.rows;

        if (items.length === 0) {
            throw new Error("This stock count has no items.");
        }

        if (items.some((item: { counted_quantity: string | null }) =>
            item.counted_quantity === null
        )) {
            throw new Error("Count every item before reconciliation.");
        }

        let adjustedItems = 0;

        for (const item of items) {
            if (item.warehouse_id !== stockCount.warehouse_id) {
                throw new Error("A count item belongs to a different warehouse.");
            }

            // Lock the current inventory record.
            const inventoryResult = await client.query(
                `SELECT quantity
                 FROM inventory
                 WHERE product_id = $1
                   AND warehouse_id = $2
                   AND bin_id = $3
                 FOR UPDATE`,
                [
                    item.product_id,
                    stockCount.warehouse_id,
                    item.bin_id
                ]
            );

            if (inventoryResult.rowCount === 0) {
                throw new Error(
                    `Inventory record missing for count item ${item.id}.`
                );
            }

            const currentQuantity = Number(
                inventoryResult.rows[0].quantity
            );

            const snapshotQuantity = Number(item.system_quantity);
            const countedQuantity = Number(item.counted_quantity);

            // Prevent overwriting stock movements made after the count began.
            if (Math.abs(currentQuantity - snapshotQuantity) > 0.0001) {
                throw new Error(
                    `Inventory changed since counting began for item ${item.id}. Review or recount this item before reconciliation.`
                );
            }

            const variance = countedQuantity - currentQuantity;

            if (Math.abs(variance) < 0.0001) {
                continue;
            }

            // Set inventory to the verified physical quantity.
            await client.query(
                `UPDATE inventory
                 SET quantity = $1,
                     updated_at = NOW()
                 WHERE product_id = $2
                   AND warehouse_id = $3
                   AND bin_id = $4`,
                [
                    countedQuantity,
                    item.product_id,
                    stockCount.warehouse_id,
                    item.bin_id
                ]
            );

            // Record an auditable adjustment transaction.
            await client.query(
                `INSERT INTO stock_transactions (
        reference_code,
        transaction_type,
        product_id,
        quantity,
        from_warehouse_id,
        from_bin_id,
        to_warehouse_id,
        to_bin_id,
        reason,
        notes
    )
    VALUES ($1, 'ADJUSTMENT', $2, $3, $4, $5, $6, $7, $8, $9)`,
                [
                    `${stockCount.count_number}-ADJ-${item.id}`,
                    item.product_id,
                    Math.abs(variance),
                    variance < 0 ? stockCount.warehouse_id : null,
                    variance < 0 ? item.bin_id : null,
                    variance > 0 ? stockCount.warehouse_id : null,
                    variance > 0 ? item.bin_id : null,
                    "Stock count reconciliation",
                    `Count: ${stockCount.count_number}; Bin: ${item.bin_id}; Previous: ${currentQuantity}; Physical: ${countedQuantity}; Variance: ${variance}`
                ]
            );

            adjustedItems++;
        }

            // Mark the session completed only after every adjustment succeeds.
            await client.query(
                `UPDATE stock_counts
             SET status = 'COMPLETED',
                 updated_at = NOW()
             WHERE id = $1`,
                [countId]
            );

            await client.query("COMMIT");

            return NextResponse.json({
                ok: true,
                countNumber: stockCount.count_number,
                adjustedItems,
                totalItems: items.length,
                message: "Stock count reconciled successfully."
            });

        } catch (error: unknown) {
            await client.query("ROLLBACK").catch(() => { });

            const message =
                error instanceof Error
                    ? error.message
                    : dbErrorMessage(error);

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
                            message.includes("Only ") ||
                            message.includes("Count every") ||
                            message.includes("Inventory") ||
                            message.includes("different warehouse") ||
                            message.includes("no items") ? 400 : 503;

            return NextResponse.json(
                {
                    error: code === "23505"
                        ? "An adjustment reference already exists."
                        : message
                },
                { status }
            );

        } finally {
            client.release();
        }
    }
