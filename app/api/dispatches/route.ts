import type { PoolClient } from "pg";
import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";

export const runtime = "nodejs";

const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET: List dispatches and their items.
export async function GET() {
    try {
        const result = await getPool().query(`
            SELECT
                d.id,
                d.dispatch_number AS "dispatchNumber",
                d.customer_name AS "customerName",
                d.recipient_name AS "recipientName",
                d.recipient_phone AS "recipientPhone",
                d.delivery_address AS "deliveryAddress",
                d.status,
                d.notes,
                d.dispatched_at AS "dispatchedAt",
                d.created_at AS "createdAt",
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', di.id,
                                'productId', di.product_id,
                                'sku', p.sku,
                                'productName', p.name,
                                'warehouseId', di.warehouse_id,
                                'warehouseName', w.name,
                                'binId', di.bin_id,
                                'binCode', b.code,
                                'quantity', di.quantity,
                                'stockTransactionId',
                                    di.stock_transaction_id
                            )
                            ORDER BY di.id
                        )
                        FROM dispatch_items di
                        JOIN products p ON p.id = di.product_id
                        JOIN warehouses w ON w.id = di.warehouse_id
                        JOIN bins b ON b.id = di.bin_id
                        WHERE di.dispatch_id = d.id
                    ),
                    '[]'::json
                ) AS items
            FROM dispatches d
            ORDER BY d.created_at DESC
        `);

        return NextResponse.json({ dispatches: result.rows });
    } catch (error) {
        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    }
}


// POST: Create a draft dispatch. No inventory is deducted here.
export async function POST(request: Request) {
    let client: PoolClient | undefined;

    try {
        const body = await request.json();

        const customerName =
            typeof body.customerName === "string"
                ? body.customerName.trim()
                : "";

        const recipientName =
            typeof body.recipientName === "string"
                ? body.recipientName.trim() || null
                : null;

        const recipientPhone =
            typeof body.recipientPhone === "string"
                ? body.recipientPhone.trim() || null
                : null;

        const deliveryAddress =
            typeof body.deliveryAddress === "string"
                ? body.deliveryAddress.trim() || null
                : null;

        const notes =
            typeof body.notes === "string"
                ? body.notes.trim() || null
                : null;

        if (!customerName || customerName.length > 150) {
            return NextResponse.json(
                { error: "Enter a customer name (maximum 150 characters)." },
                { status: 400 }
            );
        }

        if (!Array.isArray(body.items) || body.items.length === 0) {
            return NextResponse.json(
                { error: "Add at least one product to the dispatch." },
                { status: 400 }
            );
        }

        const items = body.items.map(
            (item: Record<string, unknown>) => ({
                productId:
                    typeof item.productId === "string"
                        ? item.productId.trim()
                        : "",
                warehouseId:
                    typeof item.warehouseId === "string"
                        ? item.warehouseId.trim()
                        : "",
                binId:
                    typeof item.binId === "string"
                        ? item.binId.trim()
                        : "",
                quantity: Number(item.quantity),
            })
        );

        if (
            items.some(
                (item: {
                    productId: string;
                    warehouseId: string;
                    binId: string;
                    quantity: number;
                }) =>
                    !uuidPattern.test(item.productId) ||
                    !uuidPattern.test(item.warehouseId) ||
                    !uuidPattern.test(item.binId) ||
                    !Number.isFinite(item.quantity) ||
                    item.quantity <= 0 ||
                    Math.round(item.quantity * 1000) !==
                    item.quantity * 1000
            )
        ) {
            return NextResponse.json(
                {
                    error:
                        "Every item needs a valid product, warehouse, bin and positive quantity (maximum 3 decimal places).",
                },
                { status: 400 }
            );
        }

        const itemKeys = items.map(
            (item: {
                productId: string;
                warehouseId: string;
                binId: string;
                quantity: number;
            }) => `${item.productId}:${item.binId}`
        );

        if (new Set(itemKeys).size !== itemKeys.length) {
            return NextResponse.json(
                {
                    error:
                        "The same product cannot appear twice for the same bin.",
                },
                { status: 400 }
            );
        }

        const pool = getPool();
        client = await pool.connect();

        await client.query("BEGIN");

        // Verify every product and destination location.
        for (const item of items) {
            const check = await client.query(
                `SELECT p.id
                 FROM products p
                 JOIN bins b ON b.id = $3
                 JOIN warehouses w ON w.id = b.warehouse_id
                 WHERE p.id = $1
                   AND p.is_active = TRUE
                   AND b.is_active = TRUE
                   AND w.is_active = TRUE
                   AND b.warehouse_id = $2`,
                [
                    item.productId,
                    item.warehouseId,
                    item.binId,
                ]
            );

            if (check.rowCount === 0) {
                throw new Error(
                    "A selected product, warehouse or source bin is invalid or inactive."
                );
            }
        }

        const dispatchNumber =
            `DSP-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

        const dispatchResult = await client.query(
            `INSERT INTO dispatches (
                dispatch_number,
                customer_name,
                recipient_name,
                recipient_phone,
                delivery_address,
                notes
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                id,
                dispatch_number AS "dispatchNumber",
                status`,
            [
                dispatchNumber,
                customerName,
                recipientName,
                recipientPhone,
                deliveryAddress,
                notes,
            ]
        );

        const dispatch = dispatchResult.rows[0];

        for (const item of items) {
            await client.query(
                `INSERT INTO dispatch_items (
                    dispatch_id,
                    product_id,
                    warehouse_id,
                    bin_id,
                    quantity
                )
                VALUES ($1, $2, $3, $4, $5)`,
                [
                    dispatch.id,
                    item.productId,
                    item.warehouseId,
                    item.binId,
                    item.quantity,
                ]
            );
        }

        await client.query("COMMIT");

        return NextResponse.json(
            { dispatch },
            { status: 201 }
        );
    } catch (error: unknown) {
        if (client) {
            await client.query("ROLLBACK").catch(() => { });
        }

        const code =
            typeof error === "object" &&
                error !== null &&
                "code" in error
                ? String(error.code)
                : "";

        if (code === "23505") {
            return NextResponse.json(
                { error: "A dispatch number already exists. Please try again." },
                { status: 409 }
            );
        }

        if (code === "23503") {
            return NextResponse.json(
                { error: "A selected product or warehouse location is invalid." },
                { status: 400 }
            );
        }

        const message =
            error instanceof Error
                ? error.message
                : dbErrorMessage(error);

        return NextResponse.json(
            { error: message },
            { status: message.includes("invalid or inactive") ? 400 : 503 }
        );
    } finally {
        client?.release();
    }
}


// PATCH: Confirm or cancel a draft dispatch.
export async function PATCH(request: Request) {
    let client: PoolClient | undefined;

    try {
        const body = await request.json();
        const id = Number(body.id);
        const action = String(body.action ?? "").toUpperCase();

        if (!Number.isSafeInteger(id) || id <= 0) {
            return NextResponse.json(
                { error: "A valid dispatch ID is required." },
                { status: 400 }
            );
        }

        if (!["CONFIRM", "CANCEL"].includes(action)) {
            return NextResponse.json(
                { error: "Action must be CONFIRM or CANCEL." },
                { status: 400 }
            );
        }

        client = await getPool().connect();

        await client.query("BEGIN");

        const dispatchResult = await client.query(
            `SELECT id, dispatch_number, status, notes
             FROM dispatches
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (dispatchResult.rowCount === 0) {
            throw new Error("Dispatch not found.");
        }

        const dispatch = dispatchResult.rows[0];

        if (dispatch.status !== "DRAFT") {
            throw new Error(
                "Only draft dispatches can be confirmed or cancelled."
            );
        }

        if (action === "CANCEL") {
            await client.query(
                `UPDATE dispatches
                 SET status = 'CANCELLED',
                     updated_at = NOW()
                 WHERE id = $1`,
                [id]
            );

            await client.query("COMMIT");

            return NextResponse.json({
                ok: true,
                message: "Dispatch cancelled successfully.",
            });
        }

        const itemResult = await client.query<{
            id: number | string;
            product_id: string;
            warehouse_id: string;
            bin_id: string;
            quantity: string | number;
            is_active: boolean;
        }>(
            `SELECT
                di.id,
                di.product_id,
                di.warehouse_id,
                di.bin_id,
                di.quantity,
                p.is_active
             FROM dispatch_items di
             JOIN products p ON p.id = di.product_id
             WHERE di.dispatch_id = $1
             ORDER BY di.id
             FOR UPDATE OF di, p`,
            [id]
        );

        if (itemResult.rowCount === 0) {
            throw new Error("This dispatch has no items.");
        }

        for (const item of itemResult.rows) {
            if (!item.is_active) {
                throw new Error(
                    "A product in this dispatch is inactive."
                );
            }

            // Lock and check the exact inventory row.
            const inventoryResult = await client.query(
                `SELECT quantity
                 FROM inventory
                 WHERE product_id = $1
                   AND warehouse_id = $2
                   AND bin_id = $3
                 FOR UPDATE`,
                [
                    item.product_id,
                    item.warehouse_id,
                    item.bin_id,
                ]
            );

            const available = Number(
                inventoryResult.rows[0]?.quantity ?? 0
            );

            const requested = Number(item.quantity);

            if (
                inventoryResult.rowCount === 0 ||
                available < requested
            ) {
                throw new Error(
                    `Insufficient stock for dispatch item ${item.id}. Available: ${available}, requested: ${requested}.`
                );
            }

            await client.query(
                `UPDATE inventory
                 SET quantity = quantity - $1,
                     updated_at = NOW()
                 WHERE product_id = $2
                   AND warehouse_id = $3
                   AND bin_id = $4`,
                [
                    requested,
                    item.product_id,
                    item.warehouse_id,
                    item.bin_id,
                ]
            );

            const referenceCode =
                `${dispatch.dispatch_number}-${item.id}`;

            const transactionResult = await client.query(
                `INSERT INTO stock_transactions (
                    reference_code,
                    transaction_type,
                    product_id,
                    quantity,
                    from_warehouse_id,
                    from_bin_id,
                    reason,
                    notes
                )
                VALUES (
                    $1, 'ISSUE', $2, $3, $4, $5,
                    'Customer dispatch', $6
                )
                RETURNING id`,
                [
                    referenceCode,
                    item.product_id,
                    requested,
                    item.warehouse_id,
                    item.bin_id,
                    `Dispatch ${dispatch.dispatch_number}` +
                    (dispatch.notes ? ` | ${dispatch.notes}` : ""),
                ]
            );

            await client.query(
                `UPDATE dispatch_items
                 SET stock_transaction_id = $1
                 WHERE id = $2`,
                [
                    transactionResult.rows[0].id,
                    item.id,
                ]
            );
        }

        await client.query(
            `UPDATE dispatches
             SET status = 'DISPATCHED',
                 dispatched_at = NOW(),
                 updated_at = NOW()
             WHERE id = $1`,
            [id]
        );

        await client.query("COMMIT");

        return NextResponse.json({
            ok: true,
            message: "Dispatch confirmed and inventory updated successfully.",
            dispatchNumber: dispatch.dispatch_number,
        });
    } catch (error: unknown) {
        if (client) {
            await client.query("ROLLBACK").catch(() => { });
        }

        const message =
            error instanceof Error
                ? error.message
                : dbErrorMessage(error);

        const status =
            message === "Dispatch not found." ? 404 :
                message.includes("Insufficient stock") ||
                    message.includes("Only draft") ||
                    message.includes("inactive") ||
                    message.includes("no items") ? 400 : 503;

        return NextResponse.json(
            { error: message },
            { status }
        );
    } finally {
        client?.release();
    }
}
