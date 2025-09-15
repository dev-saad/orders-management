// lib/server/woocommerce/syncOne.ts
"use server";

import {
 fetchWooCategory,
 fetchWooProduct,
 fetchWooVariations,
} from "@/lib/api/server/woocommerce/fetchers";
import { createServiceClient, getSystemUserId } from "@/lib/supabase/service";
import { getNow } from "@/lib/utils";

const toNum = (s?: string | null) => (s ? Number(s) : 0);
const nowIso = () => getNow().toISOString();

/** CATEGORY helpers */
export async function upsertWooCategoryById(wpCategoryId: number) {
 const supabase = createServiceClient();
 const c = await fetchWooCategory(wpCategoryId);

 const row = {
  name: c.name,
  slug: c.slug,
  wp_category_id: c.id,
  parent_wp_category_id: c.parent || null,
  created_at: nowIso(),
  updated_at: nowIso(),
 };

 const { error } = await supabase
  .from("categories")
  .upsert(row, { onConflict: "wp_category_id" });
 if (error) throw error;
}

export async function deleteWooCategoryById(wpCategoryId: number) {
 const supabase = createServiceClient();
 const { error } = await supabase
  .from("categories")
  .delete()
  .eq("wp_category_id", wpCategoryId);
 if (error) throw error;
}

/** PRODUCT helpers */
export async function deleteWooProductById(wpProductId: number) {
 const supabase = createServiceClient();
 const { error } = await supabase
  .from("products")
  .delete()
  .eq("wp_product_id", wpProductId);
 if (error) throw error;
}

export async function upsertWooProductById(wpProductId: number) {
 const supabase = createServiceClient();
 const SYSTEM_USER_ID = getSystemUserId();

 // 1) fetch product
 const p = await fetchWooProduct(wpProductId);

 // 2) ensure categories exist
 const categories = p.categories ?? [];
 if (categories.length) {
  const catRows = categories.map((c) => ({
   name: c.name,
   slug: c.slug,
   wp_category_id: c.id,
   parent_wp_category_id: null as number | null,
   created_at: nowIso(),
   updated_at: nowIso(),
  }));
  const { error: catErr } = await supabase
   .from("categories")
   .upsert(catRows, { onConflict: "wp_category_id" });
  if (catErr) throw catErr;
 }

 // 3) update existing or insert new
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

 const { data: existing, error: findErr } = await supabase
  .from("products")
  .select("id, name")
  .eq("wp_product_id", p.id)
  .maybeSingle();
 if (findErr) throw findErr;

 let localProductId: string;

 if (existing) {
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
   if (renameErr && String(renameErr.code) !== "23505") throw renameErr;
  }
  localProductId = existing.id as string;
 } else {
  const insertRow = {
   ...base,
   wp_product_id: p.id,
   created_at: nowIso(),
   user_id: SYSTEM_USER_ID, // 👈 stamp system user
  };
  const { data: ins, error: insErr } = await supabase
   .from("products")
   .insert(insertRow)
   .select("id")
   .single();
  if (insErr) throw insErr;
  localProductId = ins.id as string;
 }

 // 4) variants
 if (p.type === "variable") {
  const vars = await fetchWooVariations(p.id);

  const attrNames = new Set(
   vars.flatMap((v) => (v.attributes ?? []).map((a) => a.name))
  );
  const groupName =
   attrNames.size === 1 ? [...attrNames][0] ?? "Variant" : "Variant";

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
    user_id: SYSTEM_USER_ID, // optional audit
   };
  });

  if (vRows.length) {
   const { error: vErr } = await supabase
    .from("product_variants")
    .upsert(vRows, { onConflict: "wp_variant_id" });
   if (vErr) throw vErr;
  }

  // delete stale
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

 // 5) category links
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

 const desired = new Set(
  categories
   .map((c) => catMap.get(c.id))
   .filter((x): x is string => Boolean(x))
   .map((cid) => `${localProductId}::${cid}`)
 );

 const { data: existingLinks, error: linkErr } = await supabase
  .from("product_categories")
  .select("product_id, category_id")
  .eq("product_id", localProductId);
 if (linkErr) throw linkErr;

 const existingSet = new Set(
  (existingLinks ?? []).map((l) => `${l.product_id}::${l.category_id}`)
 );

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

 // 6) primary category if empty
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
