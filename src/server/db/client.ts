import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import type { Database } from "./types";

// Kept on globalThis so dev reloads don't leak a pool each time.
const cache = globalThis as { nourDb?: Database };

/** Connects on first use, so building the site needs no database. */
export function getDb(): Database {
  if (cache.nourDb) return cache.nourDb;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set (see .env.example)");
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000 });
  // An idle connection the server closed is replaced on the next query.
  pool.on("error", (error) => console.error("Idle database connection failed", error.message));
  attachDatabasePool(pool);
  return (cache.nourDb = drizzle(pool, { schema }));
}
