"use server";

import { ProductType } from "@/lib/types/productTypes";
import { capitalize } from "@/lib/utils";
import { groupBy } from "lodash";
import { createClient } from "../../server";

export async function getProducts({
 searchTerm = "",
 dateRange = { from: "", to: "" },
}) {
 const supabase = await createClient();

 // 1. Fetch products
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
        in_stock
      )
    `
  )
  .ilike("name", `%${searchTerm}%`)
  .order("created_at", { ascending: false });

 // 2. Conditionally add date filters
 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", dateRange.from)
   .lte("created_at", dateRange.to);
 }

 // 3. Execute query
 const { data, error } = await query;

 if (error) throw error;

 // 4. Format products to match previous nested variant structure
 // ...existing code...

 const formattedData = data.map((product: ProductType) => {
  // Use lodash groupBy to group variants by lowercase name
  const groupedVariants = groupBy(product.variants ?? [], (v) =>
   v.name.toLowerCase()
  );

  // Map to desired structure
  const variants = Object.entries(groupedVariants).map(([name, options]) => ({
   name: capitalize(name),
   options: options.map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
    ({ name, buying_price_delta, selling_price_delta, ...rest }: any) => ({
     ...rest,
     buying_price_delta,
     selling_price_delta,
     buying_price: product.buying_price + buying_price_delta,
     selling_price: product.selling_price + selling_price_delta,
    })
   ),
  }));

  return {
   ...product,
   variants,
  };
 });

 // ...existing code...

 return formattedData;
}

// export async function addProduct(product: Omit<ProductType, "profit">) {
//  const supabase = await createClient();
//  const { data, error } = await supabase
//   .from("products")
//   .upsert({
//    name: product.name,
//    buying_price: Number(product.buyingPrice),
//    selling_price: Number(product.sellingPrice),
//    packaging_cost: Number(product.packagingCost),
//    extra_cost: Number(product.extraCost),
//    variants: product.variants,
//   })
//   .select();

//  if (error)
//   throw new Error(
//    error.code === "23505"
//     ? "A product with same name already exist"
//     : "An unknown error has occurred"
//   );

//  return data;
// }

// export const updateProduct = async (
//  id: string,
//  product: Omit<ProductType, "id" | "profit">
// ) => {
//  const supabase = await createClient();
//  const { data, error } = await supabase
//   .from("products")
//   .update({
//    name: product.name,
//    buying_price: Number(product.buyingPrice),
//    selling_price: Number(product.sellingPrice),
//    packaging_cost: Number(product.packagingCost),
//    extra_cost: Number(product.extraCost),
//    variants: product.variants,
//   })
//   .eq("id", id)
//   .select();

//  if (error) throw error;
//  return data;
// };

// export async function deleteProducts(ids: IdType[]) {
//  const supabase = await createClient();
//  const response = await supabase.from("products").delete().in("id", ids);

//  if (response.error) throw new Error(response.error.message);

//  return response;
// }
