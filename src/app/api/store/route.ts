import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { createServerApi } from "@/server/api";
import { createContext, type CookieJar } from "@/server/context";
import { getDb } from "@/server/db/client";
import { hourlyCleanUp } from "@/server/privacy";
import { LIVE_RATES_TAG } from "@/server/rates";
import { ApiError } from "@/services/errors";
import {
  MAX_BATCH,
  methods,
  type Call,
  type CallResult,
  type MethodName,
} from "@/services/protocol";

const bodySchema = z.object({
  calls: z
    .array(
      z.object({
        method: z.string().refine((m): m is MethodName => Object.hasOwn(methods, m)),
        args: z.array(z.unknown()).max(3),
      }),
    )
    .min(1)
    .max(MAX_BATCH),
});

async function cookieJar(): Promise<CookieJar> {
  const jar = await cookies();
  return {
    get: (name) => jar.get(name)?.value,
    set: (name, value, maxAge) =>
      jar.set(name, value, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge,
      }),
    delete: (name) => jar.delete(name),
  };
}

/** Only this site's own pages may call the API (on top of SameSite cookies). */
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === request.headers.get("host");
}

async function run(api: ReturnType<typeof createServerApi>, call: Call): Promise<CallResult> {
  const [group, name] = call.method.split(".") as [string, string];
  const groups = api as unknown as Record<
    string,
    Record<string, (...args: unknown[]) => Promise<unknown>>
  >;
  try {
    return { ok: true, value: await groups[group]![name]!(...call.args) };
  } catch (error) {
    if (error instanceof ApiError) {
      const { code, message, details } = error;
      return { ok: false, error: { code, message, details } };
    }
    console.error(`API call ${call.method} failed`, error);
    return { ok: false, error: null };
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Bad request" }, { status: 400 });

  const api = createServerApi(
    createContext({
      db: getDb(),
      cookies: await cookieJar(),
      // Vercel sets this header itself, so clients can't forge it there.
      ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
      onLiveRatesChanged: () => revalidateTag(LIVE_RATES_TAG, { expire: 0 }),
    }),
  );
  // After the response, so no visitor waits for it.
  after(() =>
    hourlyCleanUp(getDb()).catch((error) => console.error("The hourly clean-up failed", error)),
  );
  const results = await Promise.all(body.data.calls.map((call) => run(api, call)));
  return Response.json({ results }, { headers: { "cache-control": "no-store" } });
}
