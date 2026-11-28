import { Pool } from "pg";
import { env } from "./env";

const isLocalDatabase =
  env.DATABASE_URL.includes("localhost") ||
  env.DATABASE_URL.includes("127.0.0.1");

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  // Cloud PostgreSQL providers like NeonDB require SSL connections.
  ssl: isLocalDatabase ? false : { rejectUnauthorized: false },
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

export async function checkDatabaseConnection(): Promise<void> {
  await pool.query("SELECT 1");
}
