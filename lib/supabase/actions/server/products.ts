"use server";

import { syncOneProductToWoo } from "@/lib/server/woocommerce/push";
import { ProductFormInput } from "@/lib/types/productTypes";
import {
 capitalize,
 customFormatChecker,
 isUuid,
 PRODUCT_CODE_RE,
} from "@/lib/utils";
import { groupBy } from "lodash";
import { createClient } from "../../server";

const productData = `  
        *,
        category: category_id(id, name),
        variants: product_variants (
          id,
          name,
          option_name,
          buying_price_delta,
          selling_price_delta,
          buying_price,
          selling_price,
          wp_variant_id,
          in_stock,
          total_cost,
          profit
        )`;

export async function getProducts({
 page = 1,
 pageSize = 40,
 searchTerm = "",
 dateRange = { from: "", to: "" },
 category = "",
}) {
 const supabase = await createClient();

 // ✅ use raw numbers to decide noPaging
 const rawPage = Number(page);
 const rawPageSize = Number(pageSize);
 const noPaging = rawPage <= 0 || rawPageSize <= 0;

 // clamp only if we're paging
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 40
  : Math.max(1, Math.min(1000, rawPageSize || 40));

 const fromItem = (pageN - 1) * pageSizeN;
 const toItem = fromItem + pageSizeN - 1;

 // 0) resolve category → UUID
 let categoryIdToFilter: string | null = null;

 if (category) {
  if (isUuid(category)) {
   categoryIdToFilter = category;
  } else {
   const { data: catRow, error: catErr } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", category)
    .single();

   if (catErr || !catRow) {
    return { rows: [], total: 0, totalPages: 1 };
   }
   categoryIdToFilter = catRow.id as string;
  }
 }

 // 1) category → product ids
 let productIdsToKeep: string[] | null = null;

 if (categoryIdToFilter) {
  const { data: links, error: linkErr } = await supabase
   .from("product_categories")
   .select("product_id")
   .eq("category_id", categoryIdToFilter);

  if (linkErr) throw new Error(linkErr.message);

  const ids = (links ?? []).map((l) => l.product_id as string);
  if (ids.length === 0) {
   return { rows: [], total: 0, totalPages: 1 };
  }
  productIdsToKeep = ids;
 }

 // 2) base products query
 let query = supabase
  .from("products")
  .select(productData, { count: "planned" })
  .order("product_code", { ascending: true });

 // search (avoid ILIKE '%%')
 const term = (searchTerm ?? "").trim();
 if (term) {
  if (customFormatChecker(PRODUCT_CODE_RE, term)) {
   query = query.eq("product_code", term.toUpperCase());
  } else {
   query = query.or(`name.ilike.%${term}%,alternative_name.ilike.%${term}%`);
  }
 }

 // date filters
 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", new Date(dateRange.from).toISOString())
   .lte("created_at", new Date(dateRange.to).toISOString());
 }

 // category filter via IN(id)
 if (productIdsToKeep) {
  query = query.in("id", productIdsToKeep);
 }

 // paging window only when enabled
 if (!noPaging) {
  query = query.range(fromItem, toItem);
 }

 const { data, count, error } = await query;
 if (error) throw new Error(error.message);

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 // variants grouping (unchanged)
 const formattedData =
  (data ?? []).map((product) => {
   const groupedVariants = groupBy(product.variants ?? [], (v) =>
    (v.name ?? "").toLowerCase()
   );
   const variants = Object.entries(groupedVariants).map(([name, options]) => ({
    name: capitalize(name),
    options,
   }));
   return { ...product, variants };
  }) ?? [];

 return { rows: formattedData, total, totalPages };
}

export const getAllProducts = async () => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("products")
  .select(productData)
  .order("name", { ascending: true });

 if (error) throw new Error(error.message);

 const formattedData =
  (data ?? []).map((product) => {
   const groupedVariants = groupBy(product.variants ?? [], (v) =>
    (v.name ?? "").toLowerCase()
   );
   const variants = Object.entries(groupedVariants).map(([name, options]) => ({
    name: capitalize(name),
    options,
   }));
   return { ...product, variants };
  }) ?? [];

 return formattedData ?? [];
};

export const getProductVariantOptions = async (id: string) => {
 const supabase = await createClient();
 const { data: options, error: error } = await supabase
  .from("product_variants")
  .select("*")
  .eq("product_id", id);

 if (error) throw new Error(error.message);

 return options;
};

export const getProductById = async (id: string) => {
 const supabase = await createClient();

 // 1. Fetch main product
 const { data: product, error: productError } = await supabase
  .from("products")
  .select(productData)
  .eq("id", id)
  .single();

 if (productError) throw productError;
 if (!product) throw new Error("Product not found");

 // 2. Fetch product variants
 const { data: variantRows, error: variantError } = await supabase
  .from("product_variants")
  .select("*")
  .eq("product_id", id);

 if (variantError) throw variantError;

 // 3. Group variants by name and format as requested
 const grouped = groupBy(variantRows ?? [], (v) => v.name);
 const variants = Object.entries(grouped).map(([name, options]) => ({
  name,
  options: options,
 }));

 return {
  ...product,
  variants,
 };
};

export async function addProduct(product: ProductFormInput) {
 const supabase = await createClient();

 // 1. Insert main product
 const { data: productData, error: productError } = await supabase
  .from("products")
  .insert({
   name: product.name,
   buying_price: Number(product.buying_price),
   selling_price: Number(product.selling_price),
   packaging_cost: Number(product.packaging_cost),
   extra_cost: Number(product.extra_cost),
   in_stock: Number(product.in_stock),
  })
  .select()
  .single();

 if (productError) {
  throw productError;
 }

 const productId = productData.id;

 // 2. Insert variants only if they exist
 if (product.variants && product.variants.length > 0) {
  const variantRows = product.variants.flatMap((variant) =>
   variant.options.map((option) => ({
    product_id: productId,
    name: variant.name,
    option_name: option.option_name,
    buying_price: option.buying_price,
    selling_price: option.selling_price,
    in_stock: option.in_stock,
   }))
  );

  if (variantRows.length > 0) {
   const { error: variantError } = await supabase
    .from("product_variants")
    .insert(variantRows);

   if (variantError) {
    throw new Error(
     "Product added, but failed to add variants: " + variantError.message
    );
   }
  }
 }

 return { productId, variants: product.variants || [] };
}

// type ProductImportInput = ProductFormInput & {
//  /** matches public.products.wp_product_id */
//  wp_product_id?: number | null;
//  created_at?: string; // ISO
//  updated_at?: string; // ISO
//  variants?: Array<{
//   name: string;
//   options: Array<{
//    option_name: string;
//    buying_price: number;
//    selling_price: number;
//    in_stock: number;
//    /** matches public.product_variants.wp_variant_id */
//    wp_variant_id?: number | null;
//    /** matches public.product_variants.wp_variant_option_id */
//    created_at?: string; // ISO
//    updated_at?: string; // ISO
//    id?: string; // ignore on insert
//   }>;
//  }>;
// };

// /**
//  * Bulk insert products (and their variant options) in one go.
//  * - Inserts products first, returns IDs in the same order.
//  * - Builds variant rows using those IDs, then inserts in one call.
//  * - Sends wp_* ids and timestamps if provided.
//  */
// export async function addProductsBulk(products: ProductImportInput[]) {
//  const supabase = await createClient();
//  if (!products?.length) return [];

//  // 1) Build product rows (preserve input order)
//  const productRows = products.map((p) => ({
//   name: p.name,
//   buying_price: Number(p.buying_price ?? 0),
//   selling_price: Number(p.selling_price ?? 0),
//   packaging_cost: Number(p.packaging_cost ?? 0),
//   extra_cost: Number(p.extra_cost ?? 0),
//   in_stock: Number(p.in_stock ?? 0),
//   // extras for your schema:
//   wp_product_id: p.wp_product_id ?? null,
//   created_at: p.created_at ?? new Date().toISOString(),
//   updated_at: p.updated_at ?? new Date().toISOString(),
//  }));

//  // 2) Insert products (returns ids in the same order)
//  const { data: insertedProducts, error: productError } = await supabase
//   .from("products")
//   .insert(productRows)
//   .select("id");

//  if (productError) throw productError;
//  if (!insertedProducts || insertedProducts.length !== products.length) {
//   throw new Error("Bulk insert mismatch: not all products were returned.");
//  }

//  // 3) Gather all variant rows using returned product ids
//  type VariantRow = {
//   product_id: string;
//   name: string;
//   option_name: string;
//   buying_price: number;
//   selling_price: number;
//   in_stock: number;
//   // extras:
//   wp_variant_id?: number | null;
//   created_at?: string;
//   updated_at?: string;
//  };

//  const variantRows: VariantRow[] = [];

//  products.forEach((p, idx) => {
//   const product_id = insertedProducts[idx].id as string;
//   if (!p.variants?.length) return;

//   p.variants.forEach((variant) => {
//    (variant.options ?? []).forEach((opt) => {
//     variantRows.push({
//      product_id,
//      name: variant.name,
//      option_name: opt.option_name,
//      buying_price: Number(opt.buying_price ?? 0),
//      selling_price: Number(opt.selling_price ?? 0),
//      in_stock: Number(opt.in_stock ?? 0),
//      // extras:
//      wp_variant_id: opt.wp_variant_id ?? null,
//      created_at: opt.created_at ?? new Date().toISOString(),
//      updated_at: opt.updated_at ?? new Date().toISOString(),
//     });
//    });
//   });
//  });

//  // 4) Insert variant rows if any
//  if (variantRows.length > 0) {
//   const { error: variantError } = await supabase
//    .from("product_variants")
//    .insert(variantRows);

//   if (variantError) {
//    throw new Error(
//     "Products added, but failed to add variants: " + variantError.message
//    );
//   }
//  }

//  // 5) Return per-product summary in input order
//  return products.map((p, i) => ({
//   productId: insertedProducts[i].id as string,
//   variants: p.variants || [],
//  }));
// }

export const updateProduct = async (id: string, product: ProductFormInput) => {
 const supabase = await createClient();

 // 1. Update main product
 const { data, error } = await supabase
  .from("products")
  .update({
   name: product.name,
   buying_price: Number(product.buying_price),
   selling_price: Number(product.selling_price),
   packaging_cost: Number(product.packaging_cost),
   extra_cost: Number(product.extra_cost),
   in_stock: Number(product.in_stock),
  })
  .eq("id", id)
  .select();

 if (error) throw error;

 // 2. Flatten all variant options and collect their ids
 const allOptions =
  product.variants?.flatMap((variant) =>
   variant.options.map((option) => ({
    ...option,
    variant_name: variant.name,
   }))
  ) || [];

 const optionIds = allOptions.filter((o) => o.id).map((o) => o.id); //[optionID, optionId]

 // 3. Delete options from Supabase that are not present in the updated list
 // Fetch all existing options for this product
 const { data: existingOptions, error: fetchError } = await supabase
  .from("product_variants")
  .select("id")
  .eq("product_id", id);
 console.log("Existing options:", existingOptions);

 if (fetchError) throw fetchError;

 const existingIds = (existingOptions ?? []).map((o) => o.id); //[optionID, optionId]
 const idsToDelete = existingIds.filter(
  (existingId) => !optionIds.includes(existingId)
 );

 if (idsToDelete.length > 0) {
  const { error: deleteError } = await supabase
   .from("product_variants")
   .delete()
   .in("id", idsToDelete);

  if (deleteError) throw deleteError;
 }

 // 4. Update existing options
 for (const option of allOptions.filter((o) => o.id)) {
  if (!option.id) return;
  const { error: updateError } = await supabase
   .from("product_variants")
   .update({
    option_name: option.option_name,
    buying_price: Number(option.buying_price),
    selling_price: Number(option.selling_price),
    in_stock: Number(option.in_stock),
    name: option.variant_name,
   })
   .eq("id", option.id);

  if (updateError) throw updateError;
 }

 // 5. Insert new options (those without id)
 const newOptions = allOptions
  .filter((o) => !o.id)
  .map((option) => ({
   product_id: id,
   name: option.variant_name,
   option_name: option.option_name,
   buying_price: Number(option.buying_price),
   selling_price: Number(option.selling_price),
   in_stock: Number(option.in_stock),
  }));

 if (newOptions.length > 0) {
  const { error: insertError } = await supabase
   .from("product_variants")
   .insert(newOptions);

  if (insertError) throw insertError;
 }

 return data;
};

export async function deleteProducts(ids: string[]) {
 const supabase = await createClient();

 const response = await supabase.from("products").delete().in("id", ids);

 if (response.error) throw new Error(response.error.message);

 return response;
}

export async function upsertProduct({
 id,
 product,
}: {
 id?: string;
 product: ProductFormInput;
}) {
 const supabase = await createClient();

 // 1) Upsert main product
 const { data: productRow, error: productErr } = await supabase
  .from("products")
  .upsert(
   [
    {
     ...(id ? { id } : null),
     name: product.name,
     alternative_name: product.alternative_name,
     buying_price: Number(product.buying_price),
     selling_price: Number(product.selling_price),
     packaging_cost: Number(product.packaging_cost),
     extra_cost: Number(product.extra_cost),
     in_stock: Number(product.in_stock ?? 0),
    },
   ],
   { onConflict: "id" }
  )
  .select()
  .single();

 if (productErr) {
  throw productErr;
 }

 const productId = productRow.id as string;

 // 2) Flatten variant options
 const allOptionRows =
  product.variants?.flatMap((variant) =>
   (variant.options ?? []).map((opt) => ({
    id: opt.id, // undefined => insert
    product_id: productId,
    name: variant.name,
    option_name: opt.option_name,
    buying_price: Number(opt.buying_price),
    selling_price: Number(opt.selling_price),
    in_stock: Number(opt.in_stock ?? 0),
   }))
  ) ?? [];

 // 3) Delete removed options
 {
  const { data: existingOptions, error: fetchErr } = await supabase
   .from("product_variants")
   .select("id")
   .eq("product_id", productId);
  if (fetchErr) throw fetchErr;

  const incomingIds = new Set(
   allOptionRows.filter((r) => r.id).map((r) => r.id as string)
  );
  const toDelete =
   (existingOptions ?? [])
    .map((r) => r.id as string)
    .filter((vid) => !incomingIds.has(vid)) ?? [];

  if (toDelete.length > 0) {
   const { error: deleteErr } = await supabase
    .from("product_variants")
    .delete()
    .in("id", toDelete);
   if (deleteErr) throw deleteErr;
  }
 }

 // 4) Upsert incoming options
 if (allOptionRows.length > 0) {
  const { error: upsertOptsErr } = await supabase
   .from("product_variants")
   .upsert(allOptionRows, { onConflict: "id" });
  if (upsertOptsErr) throw upsertOptsErr;
 }

 // 5) If there are variants, main in_stock should be 0
 if ((product.variants?.length ?? 0) > 0 && Number(productRow.in_stock) !== 0) {
  const { error: zeroErr } = await supabase
   .from("products")
   .update({ in_stock: 0 })
   .eq("id", productId);
  if (zeroErr) throw new Error(zeroErr.message);
 }

 // 6) Push to Woo (create/update product + variations + categories)
 try {
  await syncOneProductToWoo(productId);
 } catch (e) {
  // keep the app functional even if Woo hiccups
  console.error("Woo push failed:", e);
 }

 return { productId, variants: product.variants ?? [] };
}

export const getCategories = async () => {
 const supabase = await createClient();

 const { data: categories, error } = await supabase
  .from("categories")
  .select("id, name");

 if (error)
  throw new Error(
   error.message ?? "There seems to a problem fetching the categories"
  );

 return categories;
};

// type WooCategory = { id: number; name: string; slug: string; parent: number };
// type WooProduct = {
//  id: number;
//  name: string;
//  type: "simple" | "variable" | "grouped" | "external";
//  price?: string;
//  regular_price?: string;
//  sale_price?: string;
//  manage_stock?: boolean;
//  stock_quantity?: number | null;
//  categories?: Array<{ id: number; name: string; slug: string }>;
// };
// type WooVariation = {
//  id: number;
//  price?: string;
//  regular_price?: string;
//  sale_price?: string;
//  manage_stock?: boolean;
//  stock_quantity?: number | null;
//  attributes?: Array<{ id: number; name: string; option?: string }>;
// };

// /** ---------- helpers ---------- */

// /** retry wrapper around wooFetch to survive transient network / 429s */
// async function wooRetry<T>(
//  path: string,
//  tries = 4,
//  baseDelay = 450
// ): Promise<T> {
//  let lastErr: unknown;
//  for (let i = 0; i < tries; i++) {
//   try {
//    return await wooFetch<T>(path);
//   } catch (err: any) {
//    lastErr = err;
//    const msg = String(err?.message ?? err);
//    const status = Number(err?.status ?? 0);
//    const retryable =
//     msg.includes("fetch failed") ||
//     msg.includes("ECONNRESET") ||
//     msg.includes("ENOTFOUND") ||
//     status === 429 ||
//     (status >= 500 && status < 600);
//    if (!retryable || i === tries - 1) break;

//    await sleep(baseDelay * (i + 1));
//   }
//  }
//  throw lastErr;
// }

// /** pull ALL Woo categories (paged) */
// export async function fetchAllWooCategories(): Promise<WooCategory[]> {
//  const perPage = 100;
//  let page = 1;
//  const all: WooCategory[] = [];

//  while (true) {
//   const list = await wooRetry<WooCategory[]>(
//    `/products/categories?per_page=${perPage}&page=${page}`
//   );
//   if (!Array.isArray(list) || list.length === 0) break;
//   all.push(...list);
//   if (list.length < perPage) break;
//   page++;
//  }
//  return all;
// }

// /** pull ALL Woo products (paged) */
// export async function fetchAllWooProducts(): Promise<WooProduct[]> {
//  const perPage = 100;
//  let page = 1;
//  const all: WooProduct[] = [];

//  while (true) {
//   const list = await wooRetry<WooProduct[]>(
//    `/products?per_page=${perPage}&page=${page}&status=publish`
//   );
//   if (!Array.isArray(list) || list.length === 0) break;
//   all.push(...list);
//   if (list.length < perPage) break;
//   page++;
//  }
//  return all;
// }

// export async function fetchVariations(
//  wooProductId: number
// ): Promise<WooVariation[]> {
//  return wooRetry<WooVariation[]>(
//   `/products/${wooProductId}/variations?per_page=100`
//  );
// }

// /** ---------- MAIN ACTION ---------- */
// /**
//  * Sync Woo → Supabase (idempotent, robust)
//  * - Upsert categories
//  * - Attach + UPDATE existing products; INSERT new products one-by-one
//  * - Upsert variants by wp_variant_id (update if changed)
//  * - Sync product_categories links (add missing, remove stale)
//  * - Optionally set primary category on products.category_id (if empty)
//  */

export async function addStockForProducts(productIds: string[], delta: number) {
 const supabase = await createClient();
 if (!productIds?.length) return { updated_products: 0, updated_variants: 0 };

 // allow negative delta for corrections; DB guards against < 0
 const safeDelta = Number.isFinite(delta) ? Number(delta) : 0;

 const { data, error } = await supabase.rpc("add_stock_for_products", {
  p_ids: productIds,
  p_delta: safeDelta,
 });

 if (error) throw new Error(error.message);

 // function returns a single row
 const row =
  Array.isArray(data) && data[0]
   ? (data[0] as { updated_products: number; updated_variants: number })
   : { updated_products: 0, updated_variants: 0 };

 return row;
}
