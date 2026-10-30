import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
    try {
        const { rows } = await getPool().query(`
      SELECT
        b.id,
        b.code,
        b.description,
        b.warehouse_id AS "warehouseId",
        w.name AS "warehouseName"
      FROM bins b
      JOIN warehouses w ON w.id = b.warehouse_id
      WHERE b.is_active = TRUE
        AND w.is_active = TRUE
      ORDER BY w.name, b.code
    `);

        return NextResponse.json(rows);
    } catch (error) {
        return NextResponse.json(
            { error: dbErrorMessage(error) },
            { status: 503 }
        );
    }
}