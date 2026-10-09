# Implementation status — first warehouse pass

## Delivered
- Warehouse-first dashboard and navigation, replacing the old retail forecast landing experience.
- Product catalogue list/search and create form backed by PostgreSQL APIs.
- Bin-level inventory list/search backed by PostgreSQL.
- Receipt, issue, transfer and positive adjustment flow.
- Transaction history with reference, movement type and source/destination location.
- PostgreSQL schema with warehouse/bin/product/inventory/transaction relationships and constraints.
- Legacy retail-only pages redirect to the new overview; the demo prediction API has been removed from the active app routes.

## Verification status
- Source-level inspection completed.
- A full Next.js production build and PostgreSQL integration test could not be run in this environment because dependencies are not installed and the npm registry was unreachable during this pass.
- Before relying on the app, run `npm install`, apply `db/schema.sql`, start Next.js, and execute the test checklist below.

## Required smoke tests
1. Create a unique product SKU and verify it appears in Products.
2. Receive 10 units into `MAIN · A-01-01`; verify inventory shows 10.
3. Issue 4 units from that bin; verify inventory shows 6.
4. Attempt to issue 7 units; confirm the API rejects it and balance remains 6.
5. Transfer 2 units from `A-01-01` to `A-01-02`; verify balances become 4 and 2.
6. Refresh dashboard and transaction history; verify the movement ledger reflects all successful operations.
7. Try creating a duplicate SKU; verify a conflict message and no duplicate product.

## Not yet delivered
Warehouse/bin setup screens, supplier and purchase-order workflows, returns, dedicated negative stock-count reconciliation, AI analytics trained on real warehouse movements, authentication, and automated database integration tests. No public deployment is safe while APIs remain unauthenticated.
