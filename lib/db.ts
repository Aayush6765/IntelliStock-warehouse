import { Pool } from "pg";

declare global { var warehousePgPool: Pool | undefined; }
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured. Add your PostgreSQL connection string to .env.local.");
  if (!global.warehousePgPool) global.warehousePgPool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
  return global.warehousePgPool;
}
export function dbErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.includes("DATABASE_URL")) return error.message;
  return "Database request failed. Confirm the schema has been applied and PostgreSQL is reachable.";
}
