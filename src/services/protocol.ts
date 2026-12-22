/** Wire format between `http.ts` (browser) and `app/api/store/route.ts` (server). */
import type { ApiErrorCode } from "./errors";
import type { ServerApi } from "./contracts";

export const API_PATH = "/api/store";
export const MAX_BATCH = 20;

/** The callable methods, and whether they change data. Anything else is refused. */
export const methods = {
  "auth.session": "read",
  "auth.signUp": "write",
  "auth.signIn": "write",
  "auth.signInAsDemo": "write",
  "auth.signOut": "write",
  "auth.updateProfile": "write",
  "auth.deleteAccount": "write",
  "auth.saveAddress": "write",
  "auth.deleteAddress": "write",
  "catalog.stock": "read",
  "cart.get": "read",
  "cart.add": "write",
  "cart.update": "write",
  "cart.remove": "write",
  "cart.clear": "write",
  "wishlist.list": "read",
  "wishlist.toggle": "write",
  "orders.place": "write",
  "orders.listMine": "read",
  "orders.get": "read",
  "reviews.list": "read",
  "reviews.summaries": "read",
  "reviews.eligibility": "read",
  "reviews.submit": "write",
  "rates.list": "read",
  "rates.update": "write",
  "admin.orders": "read",
  "admin.setOrderStatus": "write",
  "admin.setStock": "write",
  "admin.reviews": "read",
  "admin.moderateReview": "write",
  "admin.customers": "read",
  "demo.reset": "write",
} as const satisfies Record<MethodName, "read" | "write">;

/** "cart.add", "orders.place"… every method of the contract. */
export type MethodName = {
  [G in keyof ServerApi & string]: `${G}.${keyof ServerApi[G] & string}`;
}[keyof ServerApi & string];

export type Call = { method: MethodName; args: unknown[] };

export type CallResult =
  | { ok: true; value?: unknown }
  | {
      ok: false;
      /** Null for an unexpected server error, which is never described to the client. */
      error: { code: ApiErrorCode; message: string; details?: Record<string, unknown> } | null;
    };
