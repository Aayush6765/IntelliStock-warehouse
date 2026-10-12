
import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
    try {
        const pool = getPool();

        const [metrics, recent] = await Promise.all([
            pool.query(`
        SELECT
          (
            SELECT COUNT(*)
            FROM products
            WHERE is_active
          )::int AS "productCount",

          (
            SELECT COALESCE(SUM(quantity), 0)
            FROM inventory
          )::float8 AS "unitsOnHand",

          (
            SELECT COUNT(*)
            FROM inventory i
            JOIN products p ON p.id = i.product_id
            WHERE p.is_active
              AND i.quantity <= p.reorder_level
          )::int AS "lowStockCount",

          (
            SELECT COUNT(*)
            FROM warehouses
            WHERE is_active
          )::int AS "warehouseCount"
      `),

            pool.query(`
        SELECT
          t.id,
          t.transaction_type AS type,
          t.quantity::float8 *
            CASE
              WHEN t.transaction_type IN ('ISSUE', 'TRANSFER_OUT')
                THEN -1
              ELSE 1
            END AS quantity,
          p.sku,
          p.name AS "productName",
          COALESCE(b.code, '—') AS "binCode",
          t.created_at AS "createdAt"
        FROM stock_transactions t
        JOIN products p ON p.id = t.product_id
        LEFT JOIN bins b
          ON b.id = CASE
            WHEN t.transaction_type IN ('ISSUE', 'TRANSFER_OUT')
              THEN t.from_bin_id
            ELSE COALESCE(t.to_bin_id, t.from_bin_id)
          END
        ORDER BY t.created_at DESC
        LIMIT 8
      `),
        ]);

        return NextResponse.json({
            ...metrics.rows[0],
            recentTransactions: recent.rows,
            databaseConfigured: true,
        });
    } catch (e) {
        return NextResponse.json(
            { error: dbErrorMessage(e) },
            { status: 503 }
        );
    }
}
