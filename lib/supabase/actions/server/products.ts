"use server";

import { ProductFormInput } from "@/lib/types/productTypes";
import { capitalize, customFormatChecker, PRODUCT_CODE_RE } from "@/lib/utils";
import { groupBy } from "lodash";
import { createClient } from "../../server";

export async function getProducts({
 page = 1,
 pageSize = 40,
 searchTerm = "",
 dateRange = { from: "", to: "" },
}) {
 const supabase = await createClient();

 const noPaging = page <= 0 || pageSize <= 0; // 👈 special case: fetch all
 const fromItem = (page - 1) * pageSize;
 const toItem = fromItem + pageSize - 1;

 let query = supabase
  .from("products")
  .select(
   `
        *,
        variants: product_variants (
          id,
          name,
          option_name,
          buying_price_delta,
          selling_price_delta,
          buying_price,
          selling_price,
          in_stock,
          total_cost,
          profit
        )
      `,
   { count: "exact" }
  )

  .order("product_code", { ascending: true });

 if (customFormatChecker(PRODUCT_CODE_RE, searchTerm)) {
  query = query.eq("product_code", searchTerm.toUpperCase());
 } else {
  query = query.ilike("name", `%${searchTerm}%`);
 }
 // date filters
 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", new Date(dateRange.from).toISOString())
   .lte("created_at", new Date(dateRange.to).toISOString());
 }

 // only apply range when paging
 if (!noPaging) {
  query = query.range(fromItem, toItem);
 }

 const { data, count, error } = await query;
 if (error) throw error;

 const total = count ?? data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSize));

 const formattedData = (data ?? []).map((product) => {
  const groupedVariants = groupBy(product.variants ?? [], (v) =>
   v.name.toLowerCase()
  );
  const variants = Object.entries(groupedVariants).map(([name, options]) => ({
   name: capitalize(name),
   options,
  }));
  return { ...product, variants };
 });

 return { rows: formattedData ?? [], total, totalPages };
}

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
  .select("*")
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
  options: options.map(
   ({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    name,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    product_id,
    buying_price,
    selling_price,
    buying_price_delta,
    selling_price_delta,
    ...rest
   }) => ({
    ...rest,
    buying_price_delta,
    selling_price_delta,
    buying_price,
    selling_price,
   })
  ), // remove 'name' and 'product_id' from each option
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
