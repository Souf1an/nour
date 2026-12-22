/**
 * The API contract, shared by both sides: `src/server/api.ts` implements it against the
 * database, `http.ts` calls it from the browser, and the UI depends only on these types.
 */
import type {
  Address,
  CartLine,
  ExchangeRate,
  Order,
  OrderStatus,
  Review,
  ReviewStatus,
  User,
} from "@/domain/types";
import type {
  AddressInput,
  CheckoutInput,
  ProfileInput,
  RateInput,
  ReviewInput,
  SignInInput,
  SignUpInput,
} from "./schemas";

export type AuthApi = {
  /** The signed-in user, or null. */
  session(): Promise<User | null>;
  signUp(input: SignUpInput): Promise<User>;
  signIn(input: SignInInput): Promise<User>;
  /** One-click sign-in for reviewers of the demo, into a private sandbox of their own. */
  signInAsDemo(role: "customer" | "admin"): Promise<User>;
  signOut(): Promise<void>;
  updateProfile(input: ProfileInput): Promise<User>;
  /** Permanent. Asks for the password again; not for admins or demo accounts. */
  deleteAccount(password: string): Promise<void>;
  saveAddress(
    input: AddressInput & { id?: string },
    options?: { makeDefault?: boolean },
  ): Promise<Address>;
  deleteAddress(id: string): Promise<void>;
};

export type CatalogApi = {
  /** Live stock per variant id. */
  stock(): Promise<Record<string, number>>;
};

export type CartApi = {
  /** The current cart: the account's when signed in, the guest cart otherwise. */
  get(): Promise<CartLine[]>;
  add(variantId: string, quantity?: number): Promise<CartLine[]>;
  /** Set a line's quantity; 0 removes it. */
  update(variantId: string, quantity: number): Promise<CartLine[]>;
  remove(variantId: string): Promise<CartLine[]>;
  clear(): Promise<void>;
};

export type WishlistApi = {
  list(): Promise<string[]>;
  /** Returns whether the product is now in the wishlist. */
  toggle(productSlug: string): Promise<boolean>;
};

export type OrdersApi = {
  /** Places an order from the current cart. Totals are recomputed from catalogue prices. */
  place(input: CheckoutInput): Promise<Order>;
  /** The signed-in user's orders, newest first. */
  listMine(): Promise<Order[]>;
  /** An order visible to the caller: their own, one placed as a guest in this browser, or any (admin). */
  get(number: string): Promise<Order>;
};

export type ReviewEligibility = "eligible" | "sign_in" | "not_purchased" | "already_reviewed";
export type RatingSummary = { average: number; count: number };

export type ReviewsApi = {
  /** Approved reviews, newest first. */
  list(productSlug: string): Promise<Review[]>;
  /** Average rating and count of approved reviews, per product slug. */
  summaries(): Promise<Record<string, RatingSummary>>;
  eligibility(productSlug: string): Promise<ReviewEligibility>;
  /** Verified buyers only; new reviews wait for moderation. */
  submit(input: ReviewInput): Promise<Review>;
};

export type RatesApi = {
  list(): Promise<ExchangeRate[]>;
  /** Admin only. */
  update(input: RateInput): Promise<ExchangeRate>;
};

/** Back office. Every call requires the admin role. */
export type AdminApi = {
  /** All orders, newest first. */
  orders(): Promise<Order[]>;
  /** Move an order along its lifecycle (see domain/order-status); cancelling restocks. */
  setOrderStatus(number: string, status: OrderStatus, note?: string): Promise<Order>;
  /** Set a variant's stock level. */
  setStock(variantId: string, stock: number): Promise<number>;
  /** All reviews in every status, newest first. */
  reviews(): Promise<Review[]>;
  moderateReview(id: string, status: Exclude<ReviewStatus, "pending">): Promise<Review>;
  /** Customer accounts (no password hashes). */
  customers(): Promise<User[]>;
};

/** What the server implements. */
export type ServerApi = {
  auth: AuthApi;
  catalog: CatalogApi;
  cart: CartApi;
  wishlist: WishlistApi;
  orders: OrdersApi;
  reviews: ReviewsApi;
  rates: RatesApi;
  admin: AdminApi;
  demo: {
    /** Delete the visitor's demo sandbox and sign out; the next demo sign-in starts fresh. */
    reset(): Promise<void>;
  };
};

export type Api = ServerApi & {
  /** Notified after every change made in this browser (any tab). */
  subscribe(listener: () => void): () => void;
};
