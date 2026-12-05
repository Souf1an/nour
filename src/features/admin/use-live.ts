"use client";

import { useEffect, useState } from "react";
import { getApi, type Api } from "@/services";

/**
 * Loads data from the API and reloads it after every committed change (any tab), so
 * back-office screens stay current. Pass a module-level loader so its identity is stable.
 */
export function useLive<T>(load: (api: Api) => Promise<T>): T | null {
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    const api = getApi();
    let active = true;
    const run = () =>
      load(api).then(
        (value) => active && setData(value),
        () => {}, // keep the last good data (e.g. signed out mid-session)
      );
    void run();
    const unsubscribe = api.subscribe(() => void run());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [load]);
  return data;
}

export const loadOrders = (api: Api) => api.admin.orders();
export const loadReviews = (api: Api) => api.admin.reviews();
export const loadCustomers = (api: Api) => api.admin.customers();
