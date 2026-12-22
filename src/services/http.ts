/**
 * Browser client for the API.
 *
 * - Reads made in the same tick travel in one request, so loading a page costs one round trip.
 * - Changes are sent one at a time, in order.
 * - After a change, subscribers in every tab are told to reload.
 */
import type { Api } from "./contracts";
import { ApiError } from "./errors";
import {
  API_PATH,
  MAX_BATCH,
  methods,
  type Call,
  type CallResult,
  type MethodName,
} from "./protocol";

type Pending = Call & { resolve: (value: unknown) => void; reject: (error: Error) => void };

async function send(calls: Pending[]) {
  try {
    const response = await fetch(API_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ calls: calls.map(({ method, args }) => ({ method, args })) }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`API request failed (${response.status})`);
    const { results } = (await response.json()) as { results: CallResult[] };
    calls.forEach((call, i) => {
      const result = results[i];
      if (result?.ok) call.resolve(result.value);
      else if (result?.error) {
        const { code, message, details } = result.error;
        call.reject(new ApiError(code, message, details));
      } else call.reject(new Error("Unexpected API error"));
    });
  } catch (cause) {
    const error = new Error("The API could not be reached", { cause });
    calls.forEach((call) => call.reject(error));
  }
}

export function createHttpApi(): Api {
  const listeners = new Set<() => void>();
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("nour");
  const notify = () => listeners.forEach((listener) => listener());
  channel?.addEventListener("message", notify);

  let reads: Pending[] = [];
  let lastWrite: Promise<unknown> = Promise.resolve();

  function read(call: Pending) {
    if (reads.length === 0) {
      queueMicrotask(() => {
        const batch = reads;
        reads = [];
        for (let i = 0; i < batch.length; i += MAX_BATCH) void send(batch.slice(i, i + MAX_BATCH));
      });
    }
    reads.push(call);
  }

  function call(method: MethodName, args: unknown[]): Promise<unknown> {
    if (methods[method] === "read") {
      return new Promise((resolve, reject) => read({ method, args, resolve, reject }));
    }
    const write = lastWrite.then(
      () => new Promise((resolve, reject) => void send([{ method, args, resolve, reject }])),
    );
    lastWrite = write.catch(() => {});
    return write.then((value) => {
      notify();
      channel?.postMessage("changed");
      return value;
    });
  }

  // Build { auth: { signIn: (...args) => call("auth.signIn", args), … }, … } from the list.
  const groups: Record<string, Record<string, (...args: unknown[]) => Promise<unknown>>> = {};
  for (const method of Object.keys(methods) as MethodName[]) {
    const [group, name] = method.split(".") as [string, string];
    (groups[group] ??= {})[name] = (...args) => call(method, args);
  }

  return {
    ...(groups as unknown as Omit<Api, "subscribe">),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
