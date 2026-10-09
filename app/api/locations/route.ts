import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";
export const runtime = "nodejs";
export async function GET(){try{const {rows}=await getPool().query(`SELECT w.id AS "warehouseId",w.name AS "warehouseName",b.id AS "binId",b.code AS "binCode",b.description FROM warehouses w JOIN bins b ON b.warehouse_id=w.id WHERE w.is_active AND b.is_active ORDER BY w.name,b.code`);return NextResponse.json(rows)}catch(e){return NextResponse.json({error:dbErrorMessage(e)},{status:503})}}
