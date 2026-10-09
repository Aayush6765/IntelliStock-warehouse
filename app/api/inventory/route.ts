import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";
export const runtime = "nodejs";
export async function GET() { try { const {rows} = await getPool().query(`SELECT i.id,p.id AS "productId",p.sku,p.name AS "productName",p.category,p.unit,i.quantity::float8 AS quantity,p.reorder_level::float8 AS "reorderLevel",w.id AS "warehouseId",w.name AS "warehouseName",b.id AS "binId",b.code AS "binCode",i.updated_at AS "updatedAt" FROM inventory i JOIN products p ON p.id=i.product_id JOIN warehouses w ON w.id=i.warehouse_id JOIN bins b ON b.id=i.bin_id WHERE p.is_active AND w.is_active AND b.is_active ORDER BY p.name,w.name,b.code`); return NextResponse.json(rows); } catch(e) { return NextResponse.json({error:dbErrorMessage(e)},{status:503}); } }
