// lib/woocommerce/client.ts
import { z } from "zod";

const base = process.env.WOO_BASE_URL!;
const key = process.env.WOO_CONSUMER_KEY!;
const secret = process.env.WOO_CONSUMER_SECRET!;

if (!base || !key || !secret) {
 throw new Error(
  "Woo env vars missing (WOO_BASE_URL / WOO_CONSUMER_KEY / WOO_CONSUMER_SECRET)"
 );
}

const WooError = z.object({
 code: z.string().optional(),
 message: z.string(),
 data: z.any().optional(),
});
export type WooError = z.infer<typeof WooError>;

type WooInit = RequestInit & {
 search?: Record<string, string | number | boolean | undefined>;
 /** prefer this for JSON bodies */
 json?: unknown;
};

export async function wooFetch<T>(path: string, init?: WooInit): Promise<T> {
 const url = new URL(`/wp-json/wc/v3${path}`, base);
 // Auth in query (stable with Woo)
 url.searchParams.set("consumer_key", key);
 url.searchParams.set("consumer_secret", secret);

 if (init?.search) {
  for (const [k, v] of Object.entries(init.search)) {
   if (v !== undefined) url.searchParams.set(k, String(v));
  }
 }

 // normalize body: json -> string body
 let body: BodyInit | undefined = undefined;
 if (init?.json !== undefined) {
  body = JSON.stringify(init.json);
 } else if (
  init?.body &&
  typeof init.body !== "string" &&
  !(init.body instanceof FormData)
 ) {
  // safety: stringify plain objects
  body = JSON.stringify(init.body);
 } else {
  body = init?.body ?? undefined;
 }

 const res = await fetch(url.toString(), {
  ...init,
  body,
  headers: {
   "Content-Type": "application/json",
   ...(init?.headers || {}),
  },
  cache: "no-store", // avoid Next caches for admin operations
 });

 const text = await res.text();
 const isJSON = res.headers.get("content-type")?.includes("application/json");
 const data = isJSON
  ? text
    ? JSON.parse(text)
    : null
  : (text as unknown as T);

 if (!res.ok) {
  const parsed = WooError.safeParse(data);
  const msg = parsed.success
   ? parsed.data.message
   : `Woo request failed ${res.status}`;
  throw new Error(msg);
 }
 return data as T;
}

/** sugar helpers (simple + type-safe) */
export const wooGet = <T>(path: string, search?: WooInit["search"]) =>
 wooFetch<T>(path, { method: "GET", search });

export const wooPost = <T>(path: string, json: unknown) =>
 wooFetch<T>(path, { method: "POST", json });

export const wooPut = <T>(path: string, json: unknown) =>
 wooFetch<T>(path, { method: "PUT", json });

export const wooDelete = <T>(path: string, search?: WooInit["search"]) =>
 wooFetch<T>(path, { method: "DELETE", search });

/** tiny retry helper (network, 429, 5xx). keep it optional */
export async function wooFetchRetry<T>(
 path: string,
 init?: WooInit,
 tries = 3,
 baseDelayMs = 400
): Promise<T> {
 let lastErr: unknown;
 for (let i = 0; i < tries; i++) {
  try {
   return await wooFetch<T>(path, init);
  } catch (err) {
   lastErr = err;
   const msg = String(err instanceof Error && (err?.message ?? err));
   // only retry on transient
   const retryable =
    msg.includes("fetch failed") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("429") ||
    msg.match(/failed 5\d{2}/i);
   if (!retryable || i === tries - 1) break;
   await new Promise((r) => setTimeout(r, baseDelayMs * (i + 1)));
  }
 }
 throw lastErr;
}
