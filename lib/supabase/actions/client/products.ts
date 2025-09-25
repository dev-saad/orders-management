// lib/api/products.ts
import { productData } from "@/lib/config";
import { ProductRow } from "@/lib/types/productTypes";
import { groupBy } from "lodash";
import { supabase } from "../../client";

export const getProductById = async (id: string) => {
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
