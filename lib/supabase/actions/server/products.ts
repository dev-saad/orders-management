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

export const getProductVariantOptions = async (id: string) => {
 const supabase = await createClient();
 const { data: options, error: error } = await supabase
  .from("product_variants")
  .select("*")
  .eq("product_id", id);

 if (error) throw new Error(error.message);

 return options;
};
