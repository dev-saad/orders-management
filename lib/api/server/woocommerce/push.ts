// lib/server/woocommerce/push.ts
"use server";

import { wooFetch, wooPut } from "@/lib/api/client/woocommerce/client";
import { createClient } from "@/lib/supabase/server";
import { Json } from "@/lib/types/database";
import { sleep } from "@/lib/utils";

/** Minimal Woo payloads we send/receive */
type WooProductPayload = {
 id: number;
 name: string;
 type: "simple" | "variable";
 regular_price?: string;
 manage_stock?: boolean;
 stock_quantity?: number | null;
 categories?: Array<{ id: number }>;
 attributes?: Array<{
  name: string;
  variation: boolean;
  visible: boolean;
  options: string[];
 }>;
};

type WooVariationPayload = {
 id: number;
 regular_price?: string;
 manage_stock?: boolean;
 stock_quantity?: number | null;
 attributes?: Array<{ name: string; option: string }>;
};

const nowIso = () => new Date().toISOString();

/** tiny JSON helpers so we don’t repeat stringify/headers */
async function wooPostJson<T>(path: string, body: unknown) {
 return wooFetch<T>(path, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
 });
}

async function wooPutJson<T>(path: string, body: unknown) {
 return wooFetch<T>(path, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
 });
}

/** Read local product + variants + category Woo IDs for push */
async function readLocalForWoo(productId: string) {
 const supabase = await createClient();

 // base product
 const { data: prod, error: prodErr } = await supabase
  .from("products")
  .select("id, name, selling_price, in_stock, wp_product_id")
  .eq("id", productId)
  .single();
 if (prodErr) throw prodErr;

 // flat variant rows
 const { data: variants, error: varErr } = await supabase
  .from("product_variants")
  .select("id, name, option_name, selling_price, in_stock, wp_variant_id")
  .eq("product_id", productId);
 if (varErr) throw varErr;

 // category links → resolve to Woo category ids
 const { data: links, error: linkErr } = await supabase
  .from("product_categories")
  .select("category_id")
  .eq("product_id", productId);
 if (linkErr) throw linkErr;

 let wpCatIds: number[] = [];
 if (links?.length) {
  const { data: cats, error: catsErr } = await supabase
   .from("categories")
   .select("id, wp_category_id")
   .in(
    "id",
    links.map((l) => l.category_id as string)
   );
  if (catsErr) throw catsErr;

  wpCatIds = (cats ?? [])
   .map((c) => c.wp_category_id as number | null)
   .filter((n): n is number => Number.isFinite(n));
 }

 return {
  product: prod,
  variants: variants ?? [],
  categoryWpIds: wpCatIds,
 };
}

/** Build single attribute from variant groups (we use one attribute in Woo) */
function decideAttributeName(variants: Array<{ name: string | null }>) {
 const names = new Set(
  variants.map((v) => (v.name || "Variant").trim()).filter(Boolean)
 );
 return names.size === 1 ? [...names][0]! : "Variant";
}

/** Create/Update product core in Woo, return wp_product_id */
async function pushProductCoreToWoo(args: {
 name: string;
 price: number;
 stock: number;
 isVariable: boolean;
 wpProductId?: number | null;
 categoryWpIds: number[];
 attributeName?: string; // for variable products
 attributeOptions?: string[]; // for variable products
}) {
 const {
  name,
  price,
  stock,
  isVariable,
  wpProductId,
  categoryWpIds,
  attributeName,
  attributeOptions,
 } = args;

 const categories = categoryWpIds.map((id) => ({ id }));

 if (!isVariable) {
  // SIMPLE
  const payload: Partial<WooProductPayload> = {
   name,
   type: "simple",
   regular_price: String(price || 0),
   manage_stock: true,
   stock_quantity: Math.max(0, Number.isFinite(stock) ? stock : 0),
   categories,
   attributes: [],
  };

  if (wpProductId) {
   const updated = await wooPutJson<WooProductPayload>(
    `/products/${wpProductId}`,
    payload
   );
   return updated.id;
  } else {
   const created = await wooPostJson<WooProductPayload>(`/products`, payload);
   return created.id;
  }
 }

 // VARIABLE
 const attributes =
  attributeName && attributeOptions && attributeOptions.length
   ? [
      {
       name: attributeName,
       variation: true,
       visible: true,
       options: attributeOptions,
      },
     ]
   : [];

 const payload: Partial<WooProductPayload> = {
  name,
  type: "variable",
  manage_stock: false, // per-variation stock
  stock_quantity: 0,
  categories,
  attributes,
 };

 if (wpProductId) {
  const updated = await wooPutJson<WooProductPayload>(
   `/products/${wpProductId}`,
   payload
  );
  return updated.id;
 } else {
  const created = await wooPostJson<WooProductPayload>(`/products`, payload);
  return created.id;
 }
}

/** Create/Update each variation; return a map: localVariantId -> wp_variant_id */
async function pushVariationsToWoo(args: {
 wpProductId: number;
 attributeName: string;
 options: Array<{
  localId?: string | null;
  label: string; // option_name
  price: number;
  stock: number;
  wpVariantId?: number | null;
 }>;
}) {
 const { wpProductId, attributeName, options } = args;

 const result = new Map<string, number>();

 for (const opt of options) {
  const body: Partial<WooVariationPayload> = {
   regular_price: String(opt.price || 0),
   manage_stock: true,
   stock_quantity: Math.max(0, Number.isFinite(opt.stock) ? opt.stock : 0),
   attributes: [{ name: attributeName, option: opt.label }],
  };

  if (opt.wpVariantId) {
   await wooPutJson<WooVariationPayload>(
    `/products/${wpProductId}/variations/${opt.wpVariantId}`,
    body
   );
   if (opt.localId) result.set(opt.localId, opt.wpVariantId);
  } else {
   const created = await wooPostJson<WooVariationPayload>(
    `/products/${wpProductId}/variations`,
    body
   );
   if (opt.localId) result.set(opt.localId, created.id);
  }
 }

 return result;
}

/** Public: push one local product (and its variants/categories) to Woo */
export async function syncOneProductToWoo(productId: string) {
 const supabase = await createClient();
 const { product, variants, categoryWpIds } = await readLocalForWoo(productId);

 const isVariable = (variants?.length ?? 0) > 0;
 const attributeName = isVariable ? decideAttributeName(variants) : undefined;
 const attributeOptions = isVariable
  ? Array.from(
     new Set(variants.map((v) => (v.option_name || "").trim()).filter(Boolean))
    )
  : undefined;

 // 1) create/update Woo product
 const wpProductId = await pushProductCoreToWoo({
  name: product.name as string,
  price: Number(product.selling_price ?? 0),
  stock: Number(product.in_stock ?? 0),
  isVariable,
  wpProductId: (product.wp_product_id as number | null) ?? null,
  categoryWpIds,
  attributeName,
  attributeOptions,
 });

 // Save wp_product_id if it was created just now
 if (!product.wp_product_id || Number(product.wp_product_id) !== wpProductId) {
  const { error: updErr } = await supabase
   .from("products")
   .update({ wp_product_id: wpProductId, updated_at: nowIso() })
   .eq("id", productId);
  if (updErr) throw updErr;
 }

 // 2) variations (only if variable)
 if (isVariable && attributeName) {
  const variationInputs = variants.map((v) => ({
   localId: v.id as string,
   label: v.option_name as string,
   price: Number(v.selling_price ?? 0),
   stock: Number(v.in_stock ?? 0),
   wpVariantId: (v.wp_variant_id as number | null) ?? null,
  }));

  const idMap = await pushVariationsToWoo({
   wpProductId,
   attributeName,
   options: variationInputs,
  });

  // write back new wp_variant_id for rows created now
  if (idMap.size) {
   const updateRows = Array.from(idMap.entries()).map(([localId, wpId]) => ({
    id: localId,
    wp_variant_id: wpId,
    updated_at: nowIso(),
   }));

   const { error: saveErr } = await supabase
    .from("product_variants")
    // @ts-expect-error type error
    .upsert(updateRows, { onConflict: "id" });
   if (saveErr) throw saveErr;
  }
 }
}

export async function syncWooStockForItems(
 orderItems: Array<{ product_id: string; variants?: Json[] | null }>
) {
 if (!orderItems.length) return;

 const supabase = await createClient();

 // Split items into simple vs variant
 const variantUuidSet = new Set<string>();
 const simpleProductIdSet = new Set<string>();

 for (const it of orderItems) {
  const vList = Array.isArray(it.variants) ? (it.variants as Json[]) : [];
  const uuid = vList
   .map((v) => {
    if (v && typeof v === "object" && "option_value" in v) {
     const ov = (v as Record<string, unknown>).option_value;
     if (typeof ov === "string") return ov;
    }
    return null;
   })
   .find((x): x is string => !!x);

  if (uuid) variantUuidSet.add(uuid);
  else simpleProductIdSet.add(it.product_id);
 }

 // Fetch current stock + WP ids
 type VariantRow = {
  id: string;
  wp_variant_id: number | null;
  in_stock: number;
  product_id: string;
 };
 let variantRows: VariantRow[] = [];
 if (variantUuidSet.size) {
  const { data, error } = await supabase
   .from("product_variants")
   .select("id, wp_variant_id, in_stock, product_id")
   .in("id", Array.from(variantUuidSet));
  if (error) throw error;
  variantRows = (data ?? []) as unknown as VariantRow[];
 }

 const parentIds = Array.from(new Set(variantRows.map((v) => v.product_id)));
 const allSimplePlusParents = Array.from(
  new Set([...simpleProductIdSet, ...parentIds])
 );

 type ProductRow = {
  id: string;
  wp_product_id: number | null;
  in_stock: number;
 };
 let productRows: ProductRow[] = [];
 if (allSimplePlusParents.length) {
  const { data, error } = await supabase
   .from("products")
   .select("id, wp_product_id, in_stock")
   .in("id", allSimplePlusParents);
  if (error) throw error;
  productRows = (data ?? []) as unknown as ProductRow[];
 }

 const productIdToWoo = new Map<
  string,
  { wp_product_id: number; in_stock: number }
 >();
 for (const p of productRows) {
  if (typeof p.wp_product_id === "number") {
   productIdToWoo.set(p.id, {
    wp_product_id: p.wp_product_id,
    in_stock: Number(p.in_stock ?? 0),
   });
  }
 }

 // Build Woo update calls
 const updates: Array<() => Promise<void>> = [];

 // SIMPLE -> /products/:id
 for (const pid of simpleProductIdSet) {
  const meta = productIdToWoo.get(pid);
  if (!meta) continue;
  const { wp_product_id, in_stock } = meta;
  updates.push(async () => {
   await wooPut(`/products/${wp_product_id}`, {
    manage_stock: true,
    stock_quantity: Math.max(0, Math.trunc(in_stock)),
   });
  });
 }

 // VARIANTS -> /products/:parentId/variations/:variantId
 for (const vr of variantRows) {
  if (!vr.wp_variant_id) continue;
  const parent = productIdToWoo.get(vr.product_id);
  if (!parent) continue;
  updates.push(async () => {
   await wooPut(
    `/products/${parent.wp_product_id}/variations/${vr.wp_variant_id}`,
    {
     manage_stock: true,
     stock_quantity: Math.max(0, Math.trunc(Number(vr.in_stock ?? 0))),
    }
   );
  });
 }

 // Execute in small batches to be gentle on Woo
 const BATCH = 6;
 for (let i = 0; i < updates.length; i += BATCH) {
  const slice = updates.slice(i, i + BATCH);
  await Promise.allSettled(slice.map((fn) => fn()));
  await sleep(120);
 }
}

/** Convenience: read order_items for these orders and sync all their products’ stock to Woo. */
export async function syncWooStockForOrderIds(orderIds: string[]) {
 if (!orderIds?.length) return;
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("order_items")
  .select("product_id, variants")
  .in("order_id", orderIds);
 if (error) throw error;

 const items =
  (data ?? []).map((d) => ({
   product_id: d.product_id as string,
   variants: (d.variants as Json[] | null) ?? null,
  })) ?? [];

 if (!items.length) return;
 await syncWooStockForItems(items);
}
