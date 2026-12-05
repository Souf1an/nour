/**
 * The app's API client. Today it's the in-browser mock; pointing this at a real backend
 * means providing another implementation of `Api` here. Client-side only: user data
 * lives in the visitor's browser.
 */
import type { Api } from "./contracts";
import { createMockApi } from "./mock/api";
import { browserDriver } from "./storage";

let instance: Api | null = null;

export function getApi(): Api {
  if (typeof window === "undefined") {
    throw new Error("getApi() is browser-only: user data lives in the visitor's browser.");
  }
  instance ??= createMockApi({ driver: browserDriver() });
  return instance;
}

export type * from "./contracts";
export { ApiError, isApiError, type ApiErrorCode } from "./errors";
export { DEMO_ACCOUNTS, DEMO_PASSWORD } from "./mock/seed";
export type {
  AddressInput,
  CheckoutInput,
  ProfileInput,
  RateInput,
  ReviewInput,
  SignInInput,
  SignUpInput,
} from "./schemas";
