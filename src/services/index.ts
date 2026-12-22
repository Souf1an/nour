/**
 * The app's API client. Browser-only: Server Components read the catalogue directly, and
 * anything personal is loaded after hydration.
 */
import type { Api } from "./contracts";
import { createHttpApi } from "./http";

let instance: Api | null = null;

export function getApi(): Api {
  if (typeof window === "undefined") throw new Error("getApi() is browser-only");
  instance ??= createHttpApi();
  return instance;
}

export type * from "./contracts";
export { ApiError, isApiError, type ApiErrorCode } from "./errors";
export type {
  AddressInput,
  CheckoutInput,
  ProfileInput,
  RateInput,
  ReviewInput,
  SignInInput,
  SignUpInput,
} from "./schemas";
