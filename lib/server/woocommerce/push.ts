// lib/server/woocommerce/push.ts
"use server";

import { wooFetch } from "@/lib/client/woocommerce/client";
import { createClient } from "@/lib/supabase/server";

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
