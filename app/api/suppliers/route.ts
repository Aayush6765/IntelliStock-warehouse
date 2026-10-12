
import { NextResponse } from "next/server";
import { dbErrorMessage, getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const pool = getPool();

    const result = await pool.query(`
      SELECT
        id,
        supplier_code AS "supplierCode",
        name,
        contact_person AS "contactPerson",
        email,
        phone,
        address,
        notes,
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM suppliers
      ORDER BY created_at DESC
    `);

    return NextResponse.json({ suppliers: result.rows });
  } catch (error) {
    return NextResponse.json(
      { error: dbErrorMessage(error) },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const supplierCode =
      typeof body.supplierCode === "string"
        ? body.supplierCode.trim()
        : "";

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    if (!supplierCode || !name) {
      return NextResponse.json(
        { error: "Supplier code and supplier name are required." },
        { status: 400 }
      );
    }

    const contactPerson =
      typeof body.contactPerson === "string"
        ? body.contactPerson.trim() || null
        : null;

    const email =
      typeof body.email === "string"
        ? body.email.trim() || null
        : null;

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim() || null
        : null;

    const address =
      typeof body.address === "string"
        ? body.address.trim() || null
        : null;

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim() || null
        : null;

    const pool = getPool();

    const result = await pool.query(
      `INSERT INTO suppliers
        (supplier_code, name, contact_person, email, phone, address, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING
         id,
         supplier_code AS "supplierCode",
         name,
         contact_person AS "contactPerson",
         email,
         phone,
         address,
         notes,
         is_active AS "isActive",
         created_at AS "createdAt",
         updated_at AS "updatedAt"`,
      [
        supplierCode,
        name,
        contactPerson,
        email,
        phone,
        address,
        notes,
      ]
    );

    return NextResponse.json(
      { supplier: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        { error: "That supplier code already exists. Use a unique code." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: dbErrorMessage(error) },
      { status: 503 }
    );
  }
}
