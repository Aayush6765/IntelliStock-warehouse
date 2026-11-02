
import { NextResponse } from "next/server";
import { getPool, dbErrorMessage } from "@/lib/db";

export const runtime = "nodejs";

// GET: List stock-count sessions.

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const idParam = searchParams.get("id");

        // If an ID is supplied, return one session with its items.
        if (idParam !== null) {
            const countId = Number(idParam);

            if (!Number.isSafeInteger(countId) || countId <= 0) {
                return NextResponse.json(
                    { error: "Invalid stock-count ID." },
                    { status: 400 }
                );
            }

            const countResult = await getPool().query(
                `SELECT
                    sc.id,
                    sc.count_number,
                    sc.warehouse_id,
                    w.name AS warehouse_name,
                    sc.status,
                    sc.count_date,
                    sc.notes,
                    sc.created_at
                 FROM stock_counts sc
                 JOIN warehouses w ON w.id = sc.warehouse_id
                 WHERE sc.id = $1`,
                [countId]
            );

            if (countResult.rowCount === 0) {
                return NextResponse.json(
                    { error: "Stock-count session not found." },
                    { status: 404 }
                );
            }

            const itemsResult = await getPool().query(
                `SELECT
                    sci.id,
                    sci.product_id,
                    p.sku,
                    p.name AS product_name,
                    sci.bin_id,
                    b.code AS bin_code,
                    sci.system_quantity,
                    sci.counted_quantity,
                    sci.variance,
                    sci.notes,
                    sci.counted_at
                 FROM stock_count_items sci
                 JOIN products p ON p.id = sci.product_id
                 JOIN bins b ON b.id = sci.bin_id
                 WHERE sci.stock_count_id = $1
                 ORDER BY b.code, p.sku`,
                [countId]
            );

            return NextResponse.json({
                stockCount: countResult.rows[0],
                items: itemsResult.rows
            });
        }

        // Without an ID, return all stock-count sessions.
        const result = await getPool().query(
            `SELECT
                sc.id,
                sc.count_number,
                sc.warehouse_id,
                w.name AS warehouse_name,
                sc.status,
                sc.count_date,
                sc.notes,
                sc.created_at,
                COUNT(sci.id)::int AS total_items,
                COUNT(sci.counted_quantity)::int AS counted_items
             FROM stock_counts sc
             JOIN warehouses w ON w.id = sc.warehouse_id
             LEFT JOIN stock_count_items sci
                ON sci.stock_count_id = sc.id
             GROUP BY sc.id, w.name
             ORDER BY sc.created_at DESC`
        );

        return NextResponse.json({ stockCounts: result.rows });

    } catch (error: unknown) {
        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    }
}

// POST: Create a stock-count session and snapshot current inventory.
export async function POST(request: Request) {
    const client = await getPool().connect();

    try {
        const body = await request.json();

        const warehouseId = String(body.warehouseId ?? "").trim();
        const notes = String(body.notes ?? "").trim() || null;

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (!uuidPattern.test(warehouseId)) {
            return NextResponse.json(
                { error: "Select a valid warehouse." },
                { status: 400 }
            );
        }

        await client.query("BEGIN");

        const warehouseResult = await client.query(
            `SELECT id, name
             FROM warehouses
             WHERE id = $1 AND is_active = TRUE
             FOR UPDATE`,
            [warehouseId]
        );

        if (warehouseResult.rowCount === 0) {
            throw new Error("Warehouse not found or inactive.");
        }

        const countNumber = `SC-${Date.now()}`;

        const countResult = await client.query(
            `INSERT INTO stock_counts
                (count_number, warehouse_id, status, notes)
             VALUES ($1, $2, 'IN_PROGRESS', $3)
             RETURNING id, count_number, warehouse_id, status, count_date`,
            [countNumber, warehouseId, notes]
        );

        const stockCount = countResult.rows[0];

        // Capture the current system quantity for each existing
        // inventory record in this warehouse.
        const itemsResult = await client.query(
            `INSERT INTO stock_count_items
                (stock_count_id, product_id, bin_id, system_quantity)
             SELECT
                $1,
                i.product_id,
                i.bin_id,
                i.quantity
             FROM inventory i
             JOIN products p ON p.id = i.product_id
             JOIN bins b ON b.id = i.bin_id
             WHERE i.warehouse_id = $2
               AND p.is_active = TRUE
               AND b.is_active = TRUE
             RETURNING id`,
            [stockCount.id, warehouseId]
        );

        await client.query("COMMIT");

        return NextResponse.json(
            {
                ok: true,
                stockCount,
                totalItems: itemsResult.rowCount ?? 0,
                message: "Stock-count session created successfully."
            },
            { status: 201 }
        );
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
                        message.includes("inactive") ? 400 : 503;

        return NextResponse.json(
            {
                error: code === "23505"
                    ? "This stock-count reference already exists."
                    : message
            },
            { status }
        );
    } finally {
        client.release();
    }
}

export async function PATCH(request: Request) {
    const client = await getPool().connect();

    try {
        const body = await request.json();

        const itemId = Number(body.itemId);
        const countedQuantity = Number(body.countedQuantity);

        if (
            !Number.isSafeInteger(itemId) ||
            itemId <= 0 ||
            !Number.isFinite(countedQuantity) ||
            countedQuantity < 0 ||
            !/^\d+(\.\d{1,3})?$/.test(String(body.countedQuantity))
        ) {
            return NextResponse.json(
                { error: "Enter a valid counted quantity with up to 3 decimal places." },
                { status: 400 }
            );
        }

        await client.query("BEGIN");

        const itemResult = await client.query(
            `SELECT
                sci.id,
                sci.stock_count_id,
                sc.status
             FROM stock_count_items sci
             JOIN stock_counts sc
                ON sc.id = sci.stock_count_id
             WHERE sci.id = $1
             FOR UPDATE OF sci, sc`,
            [itemId]
        );

        if (itemResult.rowCount === 0) {
            throw new Error("Stock-count item not found.");
        }

        if (itemResult.rows[0].status !== "IN_PROGRESS") {
            throw new Error("Only IN_PROGRESS stock counts can be edited.");
        }

        const result = await client.query(
            `UPDATE stock_count_items
             SET counted_quantity = $1,
                 counted_at = NOW()
             WHERE id = $2
             RETURNING id, system_quantity, counted_quantity, variance, counted_at`,
            [countedQuantity, itemId]
        );

        await client.query("COMMIT");

        return NextResponse.json({
            ok: true,
            item: result.rows[0],
            message: "Physical count saved successfully."
        });

    } catch (error: unknown) {
        await client.query("ROLLBACK").catch(() => { });

        const message =
            error instanceof Error
                ? error.message
                : dbErrorMessage(error);

        const status = message.includes("not found") ||
            message.includes("Only ")
            ? 400
            : 503;

        return NextResponse.json(
            { error: message },
            { status }
        );
    } finally {
        client.release();
    }
}
