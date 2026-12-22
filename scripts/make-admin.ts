/** Gives an existing live account access to the real back office: pnpm db:make-admin <email> */
import { and, eq } from "drizzle-orm";
import { LIVE_STORE } from "../src/server/context";
import { users } from "../src/server/db/schema";
import { connect } from "./db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: pnpm db:make-admin <email>");
  const { db, close } = connect();
  try {
    const updated = await db
      .update(users)
      .set({ role: "admin" })
      .where(and(eq(users.storeId, LIVE_STORE), eq(users.email, email)))
      .returning({ id: users.id });
    if (updated.length === 0) throw new Error("No account with that email. Sign up first.");
    console.log("Done: the account is now an admin.");
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
