// import { sleep } from "@/lib/utils";
// import { supabase } from "../../client";
// import {
//  fetchAllWooCategories,
//  fetchAllWooProducts,
//  fetchVariations,
// } from "../server/products";

// const NAME_UC = "products_name_key";
// const UNIQUE_VIOLATION = "23505";

// function chunk<T>(arr: T[], size: number): T[][] {
//  if (size <= 0 || arr.length <= size) return [arr];
//  const out: T[][] = [];
//  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
//  return out;
// }

// const toNum = (s?: string | null) => (s ? Number(s) : 0);
// const nowIso = () => new Date().toISOString();

// export async function syncWooNow(options?: {
//  setPrimaryCategory?: boolean; // default true
// }) {
//  const setPrimaryCategory = options?.setPrimaryCategory ?? true;

//  /** 1) CATEGORIES: bulk upsert */
//  const wooCats = await fetchAllWooCategories();
//  const catRows = wooCats.map((c) => ({
//   name: c.name,
//   slug: c.slug,
//   wp_category_id: c.id,
//   parent_wp_category_id: c.parent || null,
//   created_at: nowIso(),
//   updated_at: nowIso(),
//  }));

//  const { data: upsertedCats, error: catErr } = await supabase
//   .from("categories")
//   .upsert(catRows, { onConflict: "wp_category_id" })
//   .select("id, wp_category_id");
//  if (catErr) throw catErr;

//  const wpCatToLocal = new Map<number, string>();
//  for (const row of upsertedCats ?? []) {
//   wpCatToLocal.set(row.wp_category_id as number, row.id as string);
//  }

//  /** 2) PRODUCTS: fetch all from Woo */
//  const wooProducts = await fetchAllWooProducts();

//  /** 2a) PRE-ATTACH by NAME where wp_product_id IS NULL (batched) */
//  {
//   const ATTACH_CHUNK = 300;
//   for (const pack of chunk(
//    wooProducts.map((p) => ({ name: p.name, wp_product_id: p.id })),
//    ATTACH_CHUNK
//   )) {
//    const updates = await Promise.all(
//     pack.map(({ name, wp_product_id }) =>
//      supabase
//       .from("products")
//       .update({ wp_product_id, updated_at: nowIso() })
//       .eq("name", name)
//       .is("wp_product_id", null)
//     )
//    );
//    const err = updates.find((r) => r.error)?.error;
//    if (err) throw err;
//   }
//  }

//  /** 2b) Snapshot existing by wp_product_id (after attach) */
//  const wpIds = wooProducts.map((p) => p.id);
//  const { data: existingByWp, error: existErr } = await supabase
//   .from("products")
//   .select("id, name, wp_product_id")
//   .in("wp_product_id", wpIds);
//  if (existErr) throw existErr;

//  const existingMap = new Map<number, { id: string; name: string }>();
//  for (const r of existingByWp ?? []) {
//   if (r.wp_product_id) {
//    existingMap.set(r.wp_product_id as number, {
//     id: r.id as string,
//     name: r.name as string,
//    });
//   }
//  }

//  /** Build rows for UPDATE (existing) and INSERT (new) */
//  type UpdateRow = {
//   id: string;
//   buying_price: number;
//   selling_price: number;
//   packaging_cost: number;
//   extra_cost: number;
//   in_stock: number;
//   updated_at: string;
//  };
//  type InsertRow = UpdateRow & {
//   wp_product_id: number;
//   name: string;
//   created_at: string;
//  };

//  const updateRows: UpdateRow[] = [];
//  const renameTargets: Array<{ id: string; newName: string }> = [];
//  const insertRows: InsertRow[] = [];

//  for (const p of wooProducts) {
//   const base = {
//    buying_price: 0,
//    selling_price:
//     p.type === "simple" ? toNum(p.price ?? p.regular_price ?? p.sale_price) : 0,
//    packaging_cost: 0,
//    extra_cost: 0,
//    in_stock:
//     p.type === "simple" ? (p.manage_stock ? p.stock_quantity ?? 0 : 0) : 0,
//    updated_at: nowIso(),
//   };

//   const found = existingMap.get(p.id);
//   if (found) {
//    // Bulk UPDATE (no name to avoid unique collisions)
//    updateRows.push({ id: found.id, ...base });
//    // If Woo name changed, we’ll rename individually after bulk updates
//    if (found.name !== p.name) {
//     renameTargets.push({ id: found.id, newName: p.name });
//    }
//   } else {
//    // Bulk INSERT candidates
//    insertRows.push({
//     ...base,
//     wp_product_id: p.id,
//     name: p.name,
//     created_at: nowIso(),
//    });
//   }
//  }

//  /** 2c) BULK UPDATE existing rows (conflict target = id) */
//  if (updateRows.length) {
//   const UPD_CHUNK = 400;
//   for (const pack of chunk(updateRows, UPD_CHUNK)) {
//    const { error } = await supabase
//     .from("products")
//     .upsert(pack as unknown as Record<string, unknown>[], { onConflict: "id" });
//    if (error) throw error;
//    // small pacing

//    await sleep(5);
//   }
//  }

//  /** 2d) RENAME changed names one-by-one with safe fallback if the new name is taken */
//  for (const { id, newName } of renameTargets) {
//   const { error } = await supabase
//    .from("products")
//    .update({ name: newName, updated_at: nowIso() })
//    .eq("id", id);
//   if (error) {
//    // If name is taken, suffix with Woo id (keeps uniqueness without breaking)
//    if (
//     String(error.code) === UNIQUE_VIOLATION &&
//     String(error.details || "").includes(NAME_UC)
//    ) {
//     const { error: e2 } = await supabase
//      .from("products")
//      .update({ name: `${newName} (${id.slice(0, 8)})`, updated_at: nowIso() })
//      .eq("id", id);
//     if (e2) throw e2;
//    } else {
//     throw error;
//    }
//   }
//  }

//  /** 2e) BULK INSERT new rows.
//   * If a chunk trips unique(name), retry per-row and auto-suffix.
//   * product_code trigger is safe with sequence; bulk insert is OK.
//   */
//  const wpToLocalProduct = new Map<number, string>();
//  if (insertRows.length) {
//   const INS_CHUNK = 300;

//   for (const pack of chunk(insertRows, INS_CHUNK)) {
//    // First try: bulk insert

//    const bulk = await supabase
//     .from("products")
//     .insert(pack)
//     .select("id, wp_product_id");

//    if (!bulk.error && bulk.data) {
//     for (const r of bulk.data)
//      wpToLocalProduct.set(r.wp_product_id as number, r.id as string);
//     continue;
//    }

//    // If unique(name) failed, fallback to per-row with auto-suffix
//    if (
//     bulk.error &&
//     String(bulk.error.code) === UNIQUE_VIOLATION &&
//     String(bulk.error.details || "").includes(NAME_UC)
//    ) {
//     for (const row of pack) {
//      const one = await supabase
//       .from("products")
//       .insert(row)
//       .select("id, wp_product_id")
//       .single();

//      if (one.error) {
//       if (
//        String(one.error.code) === UNIQUE_VIOLATION &&
//        String(one.error.details || "").includes(NAME_UC)
//       ) {
//        // Suffix with Woo id to keep uniqueness but keep it recognizable
//        const fixed = { ...row, name: `${row.name} (${row.wp_product_id})` };

//        const retry = await supabase
//         .from("products")
//         .insert(fixed)
//         .select("id, wp_product_id")
//         .single();
//        if (retry.error) throw retry.error;
//        wpToLocalProduct.set(
//         retry.data!.wp_product_id as number,
//         retry.data!.id as string
//        );
//       } else {
//        throw one.error;
//       }
//      } else {
//       wpToLocalProduct.set(
//        one.data!.wp_product_id as number,
//        one.data!.id as string
//       );
//      }
//     }
//    } else if (bulk.error) {
//     throw bulk.error;
//    }
//   }
//  }

//  // Also include the existing mapped ids for downstream steps
//  for (const [wpId, { id }] of existingMap.entries()) {
//   wpToLocalProduct.set(wpId, id);
//  }

//  /** 3) VARIANTS: bulk upsert by wp_variant_id (chunked) */
//  const varProducts = wooProducts.filter((p) => p.type === "variable");
//  type VariantRow = {
//   product_id: string;
//   name: string;
//   option_name: string;
//   buying_price: number;
//   selling_price: number;
//   in_stock: number;
//   wp_variant_id: number;
//   created_at: string;
//   updated_at: string;
//  };
//  const variantRows: VariantRow[] = [];

//  for (const p of varProducts) {
//   const localProductId = wpToLocalProduct.get(p.id);
//   if (!localProductId) continue;

//   const vars = await fetchVariations(p.id);

//   const attrNames = new Set(
//    vars.flatMap((v) => (v.attributes ?? []).map((a) => a.name))
//   );
//   const groupName =
//    attrNames.size === 1 ? [...attrNames][0] ?? "Variant" : "Variant";

//   for (const v of vars) {
//    const label =
//     (v.attributes ?? [])
//      .map((a) => (a.option ? `${a.name}:${a.option}` : a.name))
//      .join(" | ") || String(v.id);

//    variantRows.push({
//     product_id: localProductId,
//     name: groupName,
//     option_name:
//      attrNames.size === 1 ? v.attributes?.[0]?.option ?? String(v.id) : label,
//     buying_price: 0,
//     selling_price: toNum(v.price ?? v.regular_price ?? v.sale_price),
//     in_stock: v.manage_stock ? v.stock_quantity ?? 0 : 0,
//     wp_variant_id: v.id,
//     created_at: nowIso(),
//     updated_at: nowIso(),
//    });
//   }
//  }

//  if (variantRows.length) {
//   const VAR_CHUNK = 400;
//   for (const pack of chunk(variantRows, VAR_CHUNK)) {
//    const { error } = await supabase.from("product_variants").upsert(pack, {
//     onConflict: "wp_variant_id",
//    });
//    if (error) throw error;

//    await sleep(10);
//   }
//  }

//  /** 3b) remove stale variants */
//  if (varProducts.length) {
//   const localVarProducts = varProducts
//    .map((p) => wpToLocalProduct.get(p.id))
//    .filter((id): id is string => Boolean(id));

//   const { data: existingRows, error: exErr } = await supabase
//    .from("product_variants")
//    .select("id, wp_variant_id, product_id")
//    .in("product_id", localVarProducts);
//   if (exErr) throw exErr;

//   const desiredIds = new Set(variantRows.map((r) => r.wp_variant_id));
//   const toDeleteIds =
//    (existingRows ?? [])
//     .filter(
//      (row) => row.wp_variant_id && !desiredIds.has(row.wp_variant_id as number)
//     )
//     .map((row) => row.id as string) ?? [];

//   const DEL_CHUNK = 500;
//   for (const pack of chunk(toDeleteIds, DEL_CHUNK)) {
//    if (!pack.length) continue;

//    const { error } = await supabase
//     .from("product_variants")
//     .delete()
//     .in("id", pack);
//    if (error) throw error;
//   }
//  }

//  /** 4) CATEGORY LINKS: bulk upsert links, then remove stale (chunked) */
//  type LinkRow = {
//   product_id: string;
//   category_id: string;
//   created_at: string;
//   updated_at: string;
//  };
//  const linkRows: LinkRow[] = [];

//  for (const p of wooProducts) {
//   const localPid = wpToLocalProduct.get(p.id);
//   if (!localPid) continue;

//   const wpCatIds = (p.categories ?? []).map((c) => c.id);
//   const localCatIds = wpCatIds
//    .map((wid) => wpCatToLocal.get(wid))
//    .filter((id): id is string => Boolean(id));

//   for (const cid of localCatIds) {
//    linkRows.push({
//     product_id: localPid,
//     category_id: cid,
//     created_at: nowIso(),
//     updated_at: nowIso(),
//    });
//   }
//  }

//  if (linkRows.length) {
//   const LINK_CHUNK = 800;
//   for (const pack of chunk(linkRows, LINK_CHUNK)) {
//    const { error } = await supabase.from("product_categories").upsert(pack, {
//     onConflict: "product_id,category_id",
//    });
//    if (error) throw error;
//   }
//  }

//  // remove stale links for synced products
//  const localProductIds = Array.from(wpToLocalProduct.values());
//  if (localProductIds.length) {
//   const { data: existingLinks, error: linkErr } = await supabase
//    .from("product_categories")
//    .select("product_id, category_id")
//    .in("product_id", localProductIds);
//   if (linkErr) throw linkErr;

//   const desiredKey = new Set(
//    linkRows.map((r) => `${r.product_id}::${r.category_id}`)
//   );
//   const toDelete = (existingLinks ?? []).filter(
//    (row) => !desiredKey.has(`${row.product_id}::${row.category_id}`)
//   );

//   const DEL_CHUNK = 500;
//   for (const pack of chunk(toDelete, DEL_CHUNK)) {
//    if (!pack.length) continue;

//    await Promise.all(
//     pack.map((r) =>
//      supabase
//       .from("product_categories")
//       .delete()
//       .eq("product_id", r.product_id as string)
//       .eq("category_id", r.category_id as string)
//     )
//    ).then((resList) => {
//     const err = resList.find((r) => r.error)?.error;
//     if (err) throw err;
//    });
//   }
//  }

//  /** 5) Primary category (optional): set only if empty */
//  if (setPrimaryCategory) {
//   const { data: needPrimary, error: priErr } = await supabase
//    .from("products")
//    .select("id, category_id")
//    .is("category_id", null)
//    .in("id", localProductIds);
//   if (priErr) throw priErr;

//   if (needPrimary?.length) {
//    const { data: linkMap, error: lmErr } = await supabase
//     .from("product_categories")
//     .select("product_id, category_id")
//     .in(
//      "product_id",
//      needPrimary.map((p) => p.id as string)
//     );
//    if (lmErr) throw lmErr;

//    const firstCatByProduct = new Map<string, string>();
//    for (const l of linkMap ?? []) {
//     const pid = l.product_id as string;
//     if (!firstCatByProduct.has(pid))
//      firstCatByProduct.set(pid, l.category_id as string);
//    }

//    const updates = Array.from(firstCatByProduct.entries()).map(
//     ([id, category_id]) => ({ id, category_id })
//    );

//    const UP_CHUNK = 250;
//    for (const pack of chunk(updates, UP_CHUNK)) {
//     const results = await Promise.all(
//      pack.map((u) =>
//       supabase
//        .from("products")
//        .update({ category_id: u.category_id })
//        .eq("id", u.id)
//      )
//     );
//     const err = results.find((r) => r.error)?.error;
//     if (err) throw err;
//    }
//   }
//  }

//  return {
//   productsSeen: wooProducts.length,
//   productsUpdated: updateRows.length + renameTargets.length,
//   productsInserted: insertRows.length,
//   variantsPrepared: variantRows.length,
//   linksPrepared: linkRows.length,
//  };
// }
