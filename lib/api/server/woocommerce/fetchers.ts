// lib/woocommerce/fetchers.ts
"use server";

import {
 WooCategory,
 WooProduct,
 WooVariation,
} from "../../../schemas/woocommerceShemas";
import { wooGet } from "../../client/woocommerce/client";

/** tiny util */
const isArr = (v: unknown): v is unknown[] => Array.isArray(v);

/** single item fetchers */
export async function fetchWooProduct(id: number): Promise<WooProduct> {
 const raw = await wooGet<unknown>(`/products/${id}`);
 return WooProduct.parse(raw);
}

export async function fetchWooVariations(
 productId: number
): Promise<WooVariation[]> {
 const list = await wooGet<unknown[]>(`/products/${productId}/variations`, {
  per_page: 100,
 });
 return WooVariation.array().parse(list);
}

export async function fetchWooCategory(id: number): Promise<WooCategory> {
 const raw = await wooGet<unknown>(`/products/categories/${id}`);
 return WooCategory.parse(raw);
}

/** paged → all categories */
export async function fetchAllWooCategories(): Promise<WooCategory[]> {
 const perPage = 100;
 let page = 1;
 const all: WooCategory[] = [];
 while (true) {
  const list = await wooGet<unknown[]>(`/products/categories`, {
   per_page: perPage,
   page,
  });
  const parsed = WooCategory.array().parse(list);
  if (!isArr(parsed) || parsed.length === 0) break;
  all.push(...parsed);
  if (parsed.length < perPage) break;
  page++;
 }
 return all;
}

/** paged → all products (publish) */
export async function fetchAllWooProducts(): Promise<WooProduct[]> {
 const perPage = 100;
 let page = 1;
 const all: WooProduct[] = [];
 while (true) {
  const list = await wooGet<unknown[]>(`/products`, {
   per_page: perPage,
   page,
   status: "publish",
  });
  const parsed = WooProduct.array().parse(list);
  if (!isArr(parsed) || parsed.length === 0) break;
  all.push(...parsed);
  if (parsed.length < perPage) break;
  page++;
 }
 return all;
}
