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

export async function wooFetch<T>(
 path: string,
 init?: RequestInit & {
  search?: Record<string, string | number | boolean | undefined>;
 }
): Promise<T> {
 const url = new URL(`/wp-json/wc/v3${path}`, base);
 // WooCommerce supports query auth; keep it simple and reliable.
 url.searchParams.set("consumer_key", key);
 url.searchParams.set("consumer_secret", secret);

 if (init?.search) {
  for (const [k, v] of Object.entries(init.search)) {
   if (v !== undefined) url.searchParams.set(k, String(v));
  }
 }

 const res = await fetch(url.toString(), {
  ...init,
  headers: {
   "Content-Type": "application/json",
   ...(init?.headers || {}),
  },
  // avoid Next caching for admin ops
  cache: "no-store",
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
