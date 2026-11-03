
import { NextResponse } from "next/server";
import { getPool, dbErrorMessage } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);

        const productId = searchParams.get("productId");
        const warehouseId = searchParams.get("warehouseId");
        const storeId = Number(searchParams.get("storeId") ?? 1);
        const itemId = Number(searchParams.get("itemId") ?? 1);
        const days = Number(searchParams.get("days") ?? 7);

        if (!productId || !warehouseId) {
            return NextResponse.json(
                { error: "Select a warehouse product and warehouse." },
                { status: 400 }
            );
        }

        if (
            !Number.isInteger(storeId) || storeId < 1 || storeId > 10 ||
            !Number.isInteger(itemId) || itemId < 1 || itemId > 50 ||
            ![7, 14, 30].includes(days)
        ) {
            return NextResponse.json(
                { error: "Invalid store, item or forecast horizon." },
                { status: 400 }
            );
        }

        // Read actual warehouse stock from PostgreSQL.
        const { rows } = await getPool().query(
            `SELECT
         p.id AS "productId",
         p.sku,
         p.name AS "productName",
         p.unit,
         p.reorder_level::float8 AS "reorderLevel",
         w.id AS "warehouseId",
         w.name AS "warehouseName",
         COALESCE(SUM(i.quantity), 0)::float8 AS "onHand"
       FROM products p
       CROSS JOIN warehouses w
       LEFT JOIN inventory i
         ON i.product_id = p.id
         AND i.warehouse_id = w.id
       WHERE p.id = $1
         AND w.id = $2
         AND p.is_active = TRUE
         AND w.is_active = TRUE
       GROUP BY p.id, w.id`,
            [productId, warehouseId]
        );

        if (!rows.length) {
            return NextResponse.json(
                { error: "Active product or warehouse not found." },
                { status: 404 }
            );
        }

        const stock = rows[0];

        // Request demonstration forecast from the Python service.
        const forecastResponse = await fetch(
            `http://127.0.0.1:8001/forecast?store_id=${storeId}&item_id=${itemId}&days=${days}`,
            { cache: "no-store" }
        );

        if (!forecastResponse.ok) {
            throw new Error("The forecasting service could not provide predictions.");
        }

        const forecast = await forecastResponse.json();

        const onHand = Number(stock.onHand);
        const dailyDemand = Number(forecast.average_daily_demand);
        const horizonDemand = Number(forecast.predicted_total);
        const reorderLevel = Number(stock.reorderLevel);

        const daysOfStock =
            dailyDemand > 0 ? onHand / dailyDemand : null;

        const suggestedReorderQuantity = Math.max(
            0,
            Math.ceil(horizonDemand - onHand)
        );

        let risk: "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "NO_DEMAND";

        if (dailyDemand <= 0) {
            risk = "NO_DEMAND";
        } else if (onHand <= 0 || (daysOfStock !== null && daysOfStock < 3)) {
            risk = "CRITICAL";
        } else if (horizonDemand > onHand) {
            risk = "HIGH";
        } else if (onHand <= reorderLevel || horizonDemand * 1.25 > onHand) {
            risk = "MODERATE";
        } else {
            risk = "LOW";
        }

        return NextResponse.json({
            source: "PostgreSQL inventory + Kaggle demonstration forecast",
            forecastType: "DEMONSTRATION",
            product: {
                id: stock.productId,
                sku: stock.sku,
                name: stock.productName,
                unit: stock.unit
            },
            warehouse: {
                id: stock.warehouseId,
                name: stock.warehouseName
            },
            mapping: {
                storeId,
                itemId,
                note: "Demonstration mapping only; not an automatic SKU-to-item match."
            },
            inventory: {
                onHand,
                reorderLevel,
                unit: stock.unit
            },
            demand: {
                horizonDays: days,
                predictedTotal: horizonDemand,
                averageDaily: dailyDemand,
                daysOfStockRemaining:
                    daysOfStock === null ? null : Number(daysOfStock.toFixed(2))
            },
            risk,
            suggestedReorderQuantity,
            recommendation:
                risk === "NO_DEMAND"
                    ? "No demand recorded in the selected demonstration forecast. Review before making replenishment decisions."
                    : suggestedReorderQuantity > 0
                        ? `Demonstration estimate: ${suggestedReorderQuantity} ${stock.unit} additional units to cover the selected forecast horizon.`
                        : "Current stock covers the selected demonstration forecast horizon."
        });
    } catch (error) {
        return NextResponse.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : dbErrorMessage(error)
            },
            { status: 503 }
        );
    }
}
