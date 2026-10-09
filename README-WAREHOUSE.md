# StockPilot — Warehouse Management (initial implementation)

This branch repurposes the RetailForecast Next.js application into a single-business warehouse management foundation. It supports multiple warehouses, exact bin locations, a product catalogue, stock receipts/issues/transfers, a PostgreSQL-backed inventory ledger, and a dashboard that reads live database values. Authentication is intentionally out of scope.

## Implemented in this first pass

- New warehouse navigation and overview dashboard
- Product catalogue with SKU uniqueness and reorder levels
- Bin-level inventory view
- Stock receipt, issue/dispatch, transfer and positive adjustment form
- Transaction history and search
- PostgreSQL schema, starter `MAIN` warehouse and common bins
- API endpoints for dashboard, products, locations, inventory and transactions
- Server-side validation for positive quantities and insufficient stock; transfer updates happen in a database transaction

## Prerequisites

- Node.js 20 or newer
- PostgreSQL 14 or newer
- npm

## Setup

1. Install project dependencies with `npm install` (the `pg` package has been added to `package.json`).
2. Create a PostgreSQL database, for example `stockpilot`.
3. Copy `.env.example` to `.env.local` and update `DATABASE_URL` with your database credentials.
4. Apply the schema using a PostgreSQL client:

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

   On Windows PowerShell, set `$env:DATABASE_URL` first, then run `psql $env:DATABASE_URL -f db/schema.sql`.
5. Start the application with `npm run dev` and open `http://localhost:3000`.

The schema creates a `MAIN` warehouse and five starter bins, but it does not insert fictional products or stock quantities. Add products and record receipts to see live balances. If the database is not configured, API-backed pages display a connection message rather than pretending sample values are real.

## Important current limitations

- AI/forecasting has not been reconnected to this warehouse data. Existing retail forecasting endpoints are legacy/demo behavior and should not be used for inventory decisions.
- Positive stock adjustment is implemented; negative count correction should currently be recorded as an issue with reason `Stock count`. A dedicated physical stock-count reconciliation flow is a later phase.
- Warehouse/bin setup UI, supplier/purchase-order workflows, return processing, role-based access and authentication are not implemented yet.
- The initial transaction form and APIs are a project foundation and need automated integration tests against PostgreSQL before production use. Do not expose this unauthenticated instance to a public network.

## Data model

`warehouses` → `bins`; `products`; `inventory` unique by `(product_id, warehouse_id, bin_id)`; `stock_transactions` as the auditable movement record. Stock balances are updated by the transaction API in a database transaction. A future organization/business layer can be added without making authentication part of this phase.
