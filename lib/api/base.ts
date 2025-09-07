// lib/api/base.ts

// export function getBaseUrl() {
//  // Client
//  if (typeof window !== "undefined") return "";

//  // Server (Vercel / other)
//  const host = "http://localhost:3000";

//  if (!host) return "http://localhost:3000";

//  const url = host.startsWith("http") ? host : `https://${host}`;
//  return url;
// }

// lib/api/client.ts
export type ApiFetchOptions = {
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 params?: Record<string, any>;
 cache?: RequestCache; // "force-cache" | "no-store" | "reload" | "default"
 next?: { revalidate?: number | false };
 headers?: HeadersInit;
};

export async function apiGet<T>(path: string, opts: ApiFetchOptions = {}) {
 const url = new URL(
  path,
  process.env.VERCEL_URL ||
   "https://orders-management-liart.vercel.app" ||
   "http://localhost:3000"
 );

 if (opts.params) {
  Object.entries(opts.params).forEach(([k, v]) => {
   if (v === undefined || v === null || v === "") return;
   url.searchParams.set(k, String(v));
  });
 }

 const res = await fetch(url.toString(), {
  cache: opts.cache ?? "no-store",
  next: opts.next,
  headers: {
   "Content-Type": "application/json",
   ...opts.headers,
  },
 });

 if (!res.ok) {
  const text = await res.text().catch(() => "");
  throw new Error(text || `Request failed: ${res.status}`);
 }

 return (await res.json()) as T;
}
