/** Applies pending migrations, then makes sure the live store exists. Safe to run repeatedly. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { ensureLiveStore } from "../src/server/stores";
import { connect } from "./db";

async function main() {
  // Preview deployments without a database still build; production must have one.
  if (process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL) {
    console.log("No DATABASE_URL for this preview: skipping migrations.");
    return;
  }
  const { db, close } = connect();
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    await ensureLiveStore(db);
    console.log("Database is up to date.");
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
