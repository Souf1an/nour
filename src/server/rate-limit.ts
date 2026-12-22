import { sql } from "drizzle-orm";
import { ApiError } from "@/services/errors";
import { hashToken } from "./auth";
import type { Context } from "./context";
import { rateLimits } from "./db/schema";

/** At most `max` calls per window for this action and key; throws `rate_limited` beyond it. */
export async function limit(
  ctx: Context,
  action: string,
  key: string,
  { max, minutes }: { max: number; minutes: number },
) {
  const now = ctx.now();
  const expiresAt = new Date(now.getTime() + minutes * 60_000);
  const expired = sql`${rateLimits.expiresAt} <= ${now.toISOString()}::timestamptz`;
  const [row] = await ctx.db
    .insert(rateLimits)
    // Hashed: the table never holds an IP or email address.
    .values({ key: `${action}:${hashToken(key)}`, count: 1, expiresAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        expiresAt: sql`case when ${expired} then excluded.expires_at else ${rateLimits.expiresAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  if (row!.count > max) throw new ApiError("rate_limited", "Too many attempts, try again later");
}
