"use server";

import { syncOneProductToWoo } from "@/lib/api/server/woocommerce/push";
import { productData } from "@/lib/config";
import {
 CategoryRow,
 ProductFormInput,
 ProductRow,
 ProductsType,
} from "@/lib/types/productTypes";
import {
 capitalize,
 customFormatChecker,
 isUuid,
 PRODUCT_CODE_RE,
} from "@/lib/utils";
import { groupBy } from "lodash";
import { DateRange } from "react-day-picker";
import { createClient } from "../../server";

export async function getProducts(args: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 category?: string;
 noPaging: true;
 toBeFetchData?: string;
}): Promise<ProductsType>;

export async function getProducts(args: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 category?: string;
 noPaging?: false | undefined;
 toBeFetchData?: string;
}): Promise<{ rows: ProductsType; total: number; totalPages: number }>;

export async function getProducts({
 page = 1,
 pageSize = 12,
 searchTerm,
 dateRange = { from: undefined, to: undefined },
 category,
 noPaging = false,
 toBeFetchData,
}: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 category?: string;
 noPaging?: boolean;
 toBeFetchData?: string;
}) {
 const supabase = await createClient();

 // ✅ use raw numbers to decide noPaging
 const rawPage = Number(page);
 const rawPageSize = Number(pageSize);

 // clamp only if we're paging
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 12
  : Math.max(1, Math.min(100, rawPageSize || 12));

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
  .select(toBeFetchData || productData, { count: "planned" })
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
 if (error) {
  new Error(error.message);
  return {
   rows: [],
   total: 0,
   totalPages: 1,
  };
 }

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 // variants grouping (unchanged)
 const formattedData =
  ((data ?? []) as unknown as ProductsType).map((product) => {
   const groupedVariants = groupBy(product.variants ?? [], (v) =>
    (v.name ?? "").toLowerCase()
   );
   const variants = Object.entries(groupedVariants).map(([name, options]) => ({
    name: capitalize(name),
    options,
   }));
   return { ...product, variants };
  }) ?? [];

 if (noPaging) {
  return formattedData as unknown as ProductsType;
 } else {
  return { rows: formattedData as unknown as ProductsType, total, totalPages };
 }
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
 } as unknown as ProductRow;
};

export const getCategories = async () => {
 const supabase = await createClient();

 const { data, error } = await supabase.from("categories").select("id, name");

 if (error)
  throw new Error(
   error.message ?? "There seems to a problem fetching the categories"
  );

 return data as unknown as CategoryRow[];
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
