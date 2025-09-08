// lib/utils/getBaseUrl.ts
// export function getBaseUrl() {
//  // 1. Client side → use browser origin directly
//  if (typeof window !== "undefined") {
//   return window.location.origin;
//  }

//  // 2. Server side (Production / Preview / Dev)
//  // Prefer explicit NEXT_PUBLIC_SITE_URL if set
//  if (process.env.NEXT_PUBLIC_SITE_URL) {
//   return process.env.NEXT_PUBLIC_SITE_URL;
//  }

//  // On Vercel we often have VERCEL_URL (no protocol)
//  if (process.env.VERCEL_URL) {
//   return `https://${process.env.VERCEL_URL}`;
//  }

//  // 3. Fallback → localhost
//  return "http://localhost:3000";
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
 const base = "https://orders-management-liart.vercel.app/";
 const url = new URL(path, base);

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
