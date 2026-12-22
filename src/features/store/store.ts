"use client";

/**
 * Client-side app state shared by the header, cart drawer, product page and account pages:
 * the signed-in user, the cart, live stock and exchange rates. It is a thin cache over the
 * API: every change goes through `getApi()` and the cache reloads after each one (in this tab
 * or another one).
 *
 * Read it with `useStore()` (a `useSyncExternalStore` hook): on the server and during
 * hydration it returns the empty initial state, so the static shell always matches.
 */
import { useSyncExternalStore } from "react";
import { defaultExchangeRates } from "@/data";
import type { CartLine, ExchangeRate, User } from "@/domain/types";
import { refreshPrices } from "@/features/currency/actions";
import {
  getApi,
  type ProfileInput,
  type RatingSummary,
  type SignInInput,
  type SignUpInput,
} from "@/services";

export type StoreState = {
  /** False until the first load from the API has finished. */
  ready: boolean;
  user: User | null;
  cart: CartLine[];
  /** Live stock per variant id (empty until loaded: fall back to the catalogue). */
  stock: Record<string, number>;
  rates: ExchangeRate[];
  /** Product slugs the signed-in user saved (empty for guests). */
  wishlist: string[];
  /** Approved-review average and count per product slug. */
  ratings: Record<string, RatingSummary>;
  cartOpen: boolean;
};

const initialState: StoreState = {
  ready: false,
  user: null,
  cart: [],
  stock: {},
  rates: defaultExchangeRates,
  wishlist: [],
  ratings: {},
  cartOpen: false,
};

let state = initialState;
const listeners = new Set<() => void>();
let started = false;
let loadId = 0;

function set(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

/** Reload everything from the API. Older loads that finish late are ignored. */
async function load() {
  const id = ++loadId;
  const api = getApi();
  try {
    const [user, cart, stock, rates, ratings, wishlist] = await Promise.all([
      api.auth.session(),
      api.cart.get(),
      api.catalog.stock(),
      api.rates.list(),
      api.reviews.summaries(),
      api.wishlist.list().catch(() => []), // guests have none
    ]);
    if (id === loadId) set({ ready: true, user, cart, stock, rates, ratings, wishlist });
  } catch {
    if (id === loadId) set({ ready: true });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    getApi().subscribe(() => void load());
    void load();
  }
  return () => listeners.delete(listener);
}

export function useStore(): StoreState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initialState,
  );
}

export const cartCount = (cart: readonly CartLine[]) =>
  cart.reduce((sum, line) => sum + line.quantity, 0);

// ── Actions ────────────────────────────────────────────────────────────────
// Each resolves once the cache reflects the change, so callers can await them inside a
// transition and drop their optimistic state without a flicker.

export const cartActions = {
  open: () => set({ cartOpen: true }),
  setOpen: (cartOpen: boolean) => set({ cartOpen }),
  async add(variantId: string, quantity = 1) {
    set({ cart: await getApi().cart.add(variantId, quantity) });
  },
  async update(variantId: string, quantity: number) {
    set({ cart: await getApi().cart.update(variantId, quantity) });
  },
  async remove(variantId: string) {
    set({ cart: await getApi().cart.remove(variantId) });
  },
};

/** Optimistic: the heart fills at once and rolls back if the API refuses. */
export async function toggleWishlist(slug: string) {
  const before = state.wishlist;
  set({ wishlist: before.includes(slug) ? before.filter((s) => s !== slug) : [slug, ...before] });
  try {
    await getApi().wishlist.toggle(slug);
  } catch (error) {
    set({ wishlist: before });
    throw error;
  }
}

/** Signing in merges the guest bag into the account, so everything is reloaded. */
export const authActions = {
  async signIn(input: SignInInput) {
    const user = await getApi().auth.signIn(input);
    await load();
    return user;
  },
  async signUp(input: SignUpInput) {
    const user = await getApi().auth.signUp(input);
    await load();
    return user;
  },
  async signInAsDemo(role: "customer" | "admin") {
    const user = await getApi().auth.signInAsDemo(role);
    await refreshPrices(); // the sandbox has its own exchange rates
    await load();
    return user;
  },
  async signOut() {
    const wasDemo = state.user?.demo;
    await getApi().auth.signOut();
    if (wasDemo) await refreshPrices();
    await load();
  },
  async updateProfile(input: ProfileInput) {
    const user = await getApi().auth.updateProfile(input);
    set({ user });
    return user;
  },
  async deleteAccount(password: string) {
    await getApi().auth.deleteAccount(password);
    await load();
  },
  async resetDemo() {
    await getApi().demo.reset();
    await refreshPrices();
    await load();
  },
};
