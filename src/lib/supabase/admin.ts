import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

/**
 * Privileged client using the secret key. BYPASSES Row Level Security.
 * Only for trusted server code: order creation, stock updates, Stripe webhook, seeding.
 * `server-only` makes the build fail if this is ever imported into client code.
 */
export function createAdminClient() {
  return createClient(publicEnv().NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
