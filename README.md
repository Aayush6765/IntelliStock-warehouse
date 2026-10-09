# IntelliStock — Warehouse Management System

IntelliStock is a warehouse-focused inventory management application built with Next.js, React, TypeScript, Tailwind CSS, and PostgreSQL.

## Current scope

- Warehouse dashboard and navigation
- Product catalogue with SKU-based records
- Bin-level inventory lookup
- Stock receipt, issue, transfer, and positive adjustment workflows
- Stock transaction history
- PostgreSQL schema and API routes for the core inventory workflows

See [`IMPLEMENTATION-STATUS.md`](./IMPLEMENTATION-STATUS.md) for what is implemented, what still needs work, and the manual smoke-test checklist. This is an in-progress project; do not treat it as production-ready.

## Requirements

- Node.js LTS and npm
- PostgreSQL 14+ (local or hosted)
- Git (recommended)

## Run locally

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create a local environment file by copying `.env.example` to `.env` and update `DATABASE_URL` for your PostgreSQL database. Never commit `.env` or real credentials.

3. Create the database named `stockpilot` (or update the connection string to an existing database).

4. Apply the schema:

   ```bash
   npm run db:setup
   ```

   This script requires the PostgreSQL `psql` command-line client and a valid `DATABASE_URL`.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

Before relying on the app, complete the smoke tests in `IMPLEMENTATION-STATUS.md`. A production build and live PostgreSQL integration test have not yet been confirmed in this environment.

## Git workflow

Create a private GitHub repository named `stockpilot-warehouse` (do not initialize it with a README, license, or `.gitignore` because those files are already in this project). Then, from this folder:

```bash
git init
git add .
git status
git commit -m "chore: establish StockPilot baseline"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/stockpilot-warehouse.git
git push -u origin main
```

Replace `YOUR-GITHUB-USERNAME` with your GitHub username and use the repository URL shown by GitHub. If Git says the author identity is unknown, configure it with your preferred Git name and email.

For each feature, make a small change and review it before committing:

```bash
git status
git diff
git add path/to/changed-file
 git commit -m "feat: describe the change"
git push
```

If you need to undo an uncommitted edit to a file, inspect it first with `git diff`; avoid destructive reset/clean commands unless you understand exactly what they remove.

## Important repository hygiene

- Commit `package-lock.json`; it makes dependency installs reproducible.
- Do not commit `.env`, passwords, API keys, database dumps, `node_modules`, `.next`, Python virtual environments, or generated cache files.
- Keep `.env.example` free of real secrets.
- Do not commit live customer or business data.
- The current API is not authenticated. Keep the app local/private until access controls and deployment security are addressed.
