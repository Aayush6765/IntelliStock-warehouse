
import { NextResponse } from "next/server";
import { getPool, dbErrorMessage } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
    try {
        const pool = getPool();

        const result = await pool.query(`
      SELECT
        po.id,
        po.po_number AS "poNumber",
        po.status,
        po.order_date AS "orderDate",
        po.expected_date AS "expectedDate",
        po.notes,
        po.created_at AS "createdAt",
        po.updated_at AS "updatedAt",
        s.id AS "supplierId",
        s.supplier_code AS "supplierCode",
        s.name AS "supplierName",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', poi.id,
                'productId', poi.product_id,
                'sku', p.sku,
                'productName', p.name,
                'quantityOrdered', poi.quantity_ordered,
                'quantityReceived', poi.quantity_received,
                'unitCost', poi.unit_cost
              )
              ORDER BY poi.id
            )
            FROM purchase_order_items poi
            JOIN products p ON p.id = poi.product_id
            WHERE poi.purchase_order_id = po.id
          ),
          '[]'::json
        ) AS items
      FROM purchase_orders po
      JOIN suppliers s ON s.id = po.supplier_id
      ORDER BY po.created_at DESC
    `);

        return NextResponse.json({ purchaseOrders: result.rows });
    } catch (error) {
        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    }
}

export async function POST(request: Request) {
    const pool = getPool();
    const client = await pool.connect();

    try {
        const body = await request.json();

        const poNumber =
            typeof body.poNumber === "string" ? body.poNumber.trim() : "";
        const supplierId = body.supplierId;
        const expectedDate =
            typeof body.expectedDate === "string" && body.expectedDate
                ? body.expectedDate
                : null;
        const notes =
            typeof body.notes === "string" ? body.notes.trim() || null : null;
        const items = body.items;

        if (!poNumber || poNumber.length > 30) {
            return NextResponse.json(
                { error: "Enter a purchase order number (maximum 30 characters)." },
                { status: 400 }
            );
        }

        if (
            !Number.isSafeInteger(Number(supplierId)) ||
            Number(supplierId) <= 0
        ) {
            return NextResponse.json(
                { error: "Select a valid supplier." },
                { status: 400 }
            );
        }

        if (!Array.isArray(items) || items.length === 0) {
            return NextResponse.json(
                { error: "Add at least one product to the order." },
                { status: 400 }
            );
        }

        const parsedItems = items.map((item: Record<string, unknown>) => ({
            productId:
                typeof item.productId === "string" ? item.productId.trim() : "",
            quantityOrdered: Number(item.quantity),
            unitCost: Number(item.unitCost ?? 0),
        }));

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (
            parsedItems.some(
                (item) =>
                    !uuidPattern.test(item.productId) ||
                    !Number.isSafeInteger(item.quantityOrdered) ||
                    item.quantityOrdered <= 0 ||
                    !Number.isFinite(item.unitCost) ||
                    item.unitCost < 0 ||
                    Math.round(item.unitCost * 100) !== item.unitCost * 100
            )
        ) {
            return NextResponse.json(
                { error: "Check each product, quantity, and unit cost." },
                { status: 400 }
            );
        }

        const productIds = parsedItems.map((item) => item.productId);

        if (new Set(productIds).size !== productIds.length) {
            return NextResponse.json(
                { error: "Each product can appear only once per order." },
                { status: 400 }
            );
        }

        if (
            expectedDate &&
            !/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)
        ) {
            return NextResponse.json(
                { error: "Expected date must use YYYY-MM-DD format." },
                { status: 400 }
            );
        }

        await client.query("BEGIN");

        const supplier = await client.query(
            `SELECT id FROM suppliers
       WHERE id = $1 AND is_active = TRUE
       FOR SHARE`,
            [Number(supplierId)]
        );

        if (supplier.rowCount === 0) {
            await client.query("ROLLBACK");
            return NextResponse.json(
                { error: "Supplier not found or inactive." },
                { status: 400 }
            );
        }

        const products = await client.query(
            `SELECT id FROM products
       WHERE id = ANY($1::uuid[])`,
            [productIds]
        );

        if (products.rowCount !== productIds.length) {
            await client.query("ROLLBACK");
            return NextResponse.json(
                { error: "One or more products do not exist." },
                { status: 400 }
            );
        }

        const orderResult = await client.query(
            `INSERT INTO purchase_orders
         (po_number, supplier_id, expected_date, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING id, po_number AS "poNumber", status,
                 order_date AS "orderDate",
                 expected_date AS "expectedDate",
                 notes`,
            [poNumber, Number(supplierId), expectedDate, notes]
        );

        const order = orderResult.rows[0];

        for (const item of parsedItems) {
            await client.query(
                `INSERT INTO purchase_order_items
           (purchase_order_id, product_id,
            quantity_ordered, unit_cost)
         VALUES ($1, $2, $3, $4)`,
                [
                    order.id,
                    item.productId,
                    item.quantityOrdered,
                    item.unitCost,
                ]
            );
        }

        await client.query("COMMIT");

        return NextResponse.json(
            { purchaseOrder: order, itemCount: parsedItems.length },
            { status: 201 }
        );
    } catch (error: unknown) {
        await client.query("ROLLBACK").catch(() => { });

        const code =
            typeof error === "object" &&
                error !== null &&
                "code" in error
                ? String(error.code)
                : "";

        if (code === "23505") {
            return NextResponse.json(
                { error: "That purchase order number already exists." },
                { status: 409 }
            );
        }

        if (code === "23503") {
            return NextResponse.json(
                { error: "The selected supplier or product is invalid." },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    } finally {
        client.release();
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const id = Number(body.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return NextResponse.json(
                { error: "A valid purchase order ID is required." },
                { status: 400 }
            );
        }

        const result = await getPool().query(
            `UPDATE purchase_orders
             SET status = 'ORDERED',
                 updated_at = NOW()
             WHERE id = $1
               AND status = 'DRAFT'
             RETURNING id, po_number AS "poNumber", status`,
            [id]
        );

        if (result.rowCount === 0) {
            return NextResponse.json(
                { error: "Purchase order not found or is no longer a draft." },
                { status: 409 }
            );
        }

        return NextResponse.json({
            ok: true,
            purchaseOrder: result.rows[0]
        });
    } catch (error) {
        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    }
}
