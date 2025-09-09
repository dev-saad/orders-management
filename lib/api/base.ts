import { getBaseUrl } from "../utils";

export type ApiFetchOptions = {
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 params?: Record<string, any>;
 cache?: RequestCache;
 next?: { revalidate?: number | false };
 headers?: HeadersInit;
};

export async function apiGet<T>(path: string, opts: ApiFetchOptions = {}) {
 const base = getBaseUrl();
 // const base = "http://localhost:3000";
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
  return Promise.reject(
   new Error(`API GET ${path} failed: ${res.status} ${text}`)
  );
 }

 return (await res.json()) as T;
}
