"use server";

import { createClient } from "@/lib/supabase/server";
import { wooFetch } from "@/lib/woocommerce/client";

// ---- Minimal Woo shapes ----
type WooCategory = { id: number; name: string; slug: string; parent: number };
type WooProduct = {
 id: number;
 name: string;
 type: "simple" | "variable" | "grouped" | "external";
 price?: string;
 regular_price?: string;
 sale_price?: string;
 manage_stock?: boolean;
 stock_quantity?: number | null;
 categories?: Array<{ id: number; name: string; slug: string }>;
};
type WooVariation = {
 id: number;
 price?: string;
 regular_price?: string;
 sale_price?: string;
 manage_stock?: boolean;
 stock_quantity?: number | null;
 attributes?: Array<{ id: number; name: string; option?: string }>;
};

const toNum = (s?: string | null) => (s ? Number(s) : 0);
const nowIso = () => new Date().toISOString();

// --------- single fetchers ---------
async function fetchWooProduct(id: number): Promise<WooProduct> {
 return wooFetch<WooProduct>(`/products/${id}`);
}
async function fetchWooVariations(productId: number): Promise<WooVariation[]> {
 return wooFetch<WooVariation[]>(
  `/products/${productId}/variations?per_page=100`
 );
}
async function fetchWooCategory(id: number): Promise<WooCategory> {
 return wooFetch<WooCategory>(`/products/categories/${id}`);
}

// --------- CATEGORY helpers ---------
export async function upsertWooCategoryById(wpCategoryId: number) {
 const supabase = await createClient();
 const c = await fetchWooCategory(wpCategoryId);

 const row = {
  name: c.name,
  slug: c.slug,
  wp_category_id: c.id,
  parent_wp_category_id: c.parent || null,
  created_at: nowIso(),
  updated_at: nowIso(),
 };

 const { error } = await supabase.from("categories").upsert(row, {
  onConflict: "wp_category_id",
 });
 if (error) throw error;
}

export async function deleteWooCategoryById(wpCategoryId: number) {
 const supabase = await createClient();
 // delete category by wp id; FK on product_categories should cascade or we delete links separately
 const { error } = await supabase
  .from("categories")
  .delete()
  .eq("wp_category_id", wpCategoryId);
 if (error) throw error;
}

// --------- PRODUCT helpers ---------
export async function deleteWooProductById(wpProductId: number) {
 const supabase = await createClient();
 // Deleting the product should cascade to product_variants and product_categories if your FKs are set with ON DELETE CASCADE
 const { error } = await supabase
  .from("products")
  .delete()
  .eq("wp_product_id", wpProductId);
 if (error) throw error;
}

export async function upsertWooProductById(wpProductId: number) {
 const supabase = await createClient();

 // 1) Fetch product (and variations if needed)
 const p = await fetchWooProduct(wpProductId);

 // 2) Ensure all referenced categories exist locally (by wp_category_id)
 const categories = p.categories ?? [];
 if (categories.length) {
  const catRows = categories.map((c) => ({
   name: c.name,
   slug: c.slug,
   wp_category_id: c.id,
   parent_wp_category_id: null as number | null, // Woo category from product payload doesn’t include parent here
   created_at: nowIso(),
   updated_at: nowIso(),
  }));
  const { error: catErr } = await supabase.from("categories").upsert(catRows, {
   onConflict: "wp_category_id",
  });
  if (catErr) throw catErr;
 }

 // Build base product fields
 const base = {
  name: p.name,
  buying_price: 0,
  selling_price:
   p.type === "simple" ? toNum(p.price ?? p.regular_price ?? p.sale_price) : 0,
  packaging_cost: 0,
  extra_cost: 0,
  in_stock:
   p.type === "simple" ? (p.manage_stock ? p.stock_quantity ?? 0 : 0) : 0,
  updated_at: nowIso(),
 };

 // 3) Upsert product by wp_product_id
 // Try update first (avoid touching product_code trigger)
 const { data: existing, error: findErr } = await supabase
  .from("products")
  .select("id, name")
  .eq("wp_product_id", p.id)
  .maybeSingle();
 if (findErr) throw findErr;

 let localProductId: string;

 if (existing) {
  // Update numbers/stock; then try to rename (handle unique collision)
  const { error: updErr } = await supabase
   .from("products")
   .update(base)
   .eq("id", existing.id)
   .select("id")
   .single();
  if (updErr) throw updErr;

  if (existing.name !== p.name) {
   const { error: renameErr } = await supabase
    .from("products")
    .update({ name: p.name, updated_at: nowIso() })
    .eq("id", existing.id);
   // If name unique, keep old name; we still synced numbers/stock.
   if (renameErr && String(renameErr.code) !== "23505") throw renameErr;
  }

  localProductId = existing.id as string;
 } else {
  // Insert new one (one-by-one so product_code trigger is safe)
  const insertRow = { ...base, wp_product_id: p.id, created_at: nowIso() };
  const { data: ins, error: insErr } = await supabase
   .from("products")
   .insert(insertRow)
   .select("id")
   .single();
  if (insErr) throw insErr;
  localProductId = ins.id as string;
 }

 // 4) Variants
 if (p.type === "variable") {
  const vars = await fetchWooVariations(p.id);
  const attrNames = new Set(
   vars.flatMap((v) => (v.attributes ?? []).map((a) => a.name))
  );
  const groupName =
   attrNames.size === 1 ? [...attrNames][0] ?? "Variant" : "Variant";

  // Prepare rows and upsert by wp_variant_id
  const vRows = vars.map((v) => {
   const label =
    (v.attributes ?? [])
     .map((a) => (a.option ? `${a.name}:${a.option}` : a.name))
     .join(" | ") || String(v.id);
   return {
    product_id: localProductId,
    name: groupName,
    option_name:
     attrNames.size === 1 ? v.attributes?.[0]?.option ?? String(v.id) : label,
    buying_price: 0,
    selling_price: toNum(v.price ?? v.regular_price ?? v.sale_price),
    in_stock: v.manage_stock ? v.stock_quantity ?? 0 : 0,
    wp_variant_id: v.id,
    created_at: nowIso(),
    updated_at: nowIso(),
   };
  });

  if (vRows.length) {
   const { error: vErr } = await supabase
    .from("product_variants")
    .upsert(vRows, {
     onConflict: "wp_variant_id",
    });
   if (vErr) throw vErr;
  }

  // Remove stale variants that no longer exist
  const desiredIds = new Set(vars.map((v) => v.id));
  const { data: existingVar, error: exErr } = await supabase
   .from("product_variants")
   .select("id, wp_variant_id")
   .eq("product_id", localProductId);
  if (exErr) throw exErr;

  const toDelete =
   (existingVar ?? [])
    .filter(
     (row) => row.wp_variant_id && !desiredIds.has(row.wp_variant_id as number)
    )
    .map((row) => row.id as string) ?? [];
  if (toDelete.length) {
   const { error: delErr } = await supabase
    .from("product_variants")
    .delete()
    .in("id", toDelete);
   if (delErr) throw delErr;
  }
 }

 // 5) Category links (many-to-many)
 // Map Woo category ids to local ids
 const wpIds = categories.map((c) => c.id);
 let catMap = new Map<number, string>();
 if (wpIds.length) {
  const { data: catRows, error: catqErr } = await supabase
   .from("categories")
   .select("id, wp_category_id")
   .in("wp_category_id", wpIds);
  if (catqErr) throw catqErr;
  catMap = new Map(
   catRows?.map((r) => [r.wp_category_id as number, r.id as string]) ?? []
  );
 }

 // Desired links
 const desired = new Set(
  categories
   .map((c) => catMap.get(c.id))
   .filter((x): x is string => Boolean(x))
   .map((cid) => `${localProductId}::${cid}`)
 );

 // Existing links
 const { data: existingLinks, error: linkErr } = await supabase
  .from("product_categories")
  .select("product_id, category_id")
  .eq("product_id", localProductId);
 if (linkErr) throw linkErr;

 const existingSet = new Set(
  (existingLinks ?? []).map((l) => `${l.product_id}::${l.category_id}`)
 );

 // Add missing
 const toInsert = [...desired]
  .filter((k) => !existingSet.has(k))
  .map((k) => {
   const [, category_id] = k.split("::");
   return {
    product_id: localProductId,
    category_id,
    created_at: nowIso(),
    updated_at: nowIso(),
   };
  });
 if (toInsert.length) {
  const { error: insLinkErr } = await supabase
   .from("product_categories")
   .insert(toInsert);
  if (insLinkErr) throw insLinkErr;
 }

 // Remove stale
 const toRemove = [...existingSet].filter((k) => !desired.has(k));
 for (const key of toRemove) {
  const [, category_id] = key.split("::");
  const { error: delLinkErr } = await supabase
   .from("product_categories")
   .delete()
   .eq("product_id", localProductId)
   .eq("category_id", category_id);
  if (delLinkErr) throw delLinkErr;
 }

 // 6) (Optional) set primary category if empty, pick first linked
 const { data: prodRow, error: prErr } = await supabase
  .from("products")
  .select("id, category_id")
  .eq("id", localProductId)
  .single();
 if (prErr) throw prErr;

 if (!prodRow.category_id) {
  const { data: linked, error: lErr } = await supabase
   .from("product_categories")
   .select("category_id")
   .eq("product_id", localProductId)
   .limit(1);
  if (lErr) throw lErr;
  if (linked?.[0]?.category_id) {
   const { error: setErr } = await supabase
    .from("products")
    .update({ category_id: linked[0].category_id, updated_at: nowIso() })
    .eq("id", localProductId);
   if (setErr) throw setErr;
  }
 }
}
