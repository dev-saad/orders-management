"use server";

import { IdType } from "@/lib/types";
import { ProductType } from "@/lib/types/productTypes";
import { createClient } from "../../server";

export async function getProducts({
 searchTerm = "",
 dateRange = { from: "", to: "" },
}) {
 const supabase = await createClient();
 let query = supabase.from("products").select("*");

 query = query
  .or(`name.ilike.%${searchTerm}%`)
  .order("created_at", { ascending: false });
 // Conditionally add date filters
 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", dateRange.from)
   .lte("created_at", dateRange.to);
 }

 const { data, error } = await query;

 if (error) throw error;
 return data;
}

export const getProductById = async (id: string) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("products")
  .select("*")
  .eq("id", id)
  .single();

 if (error) throw error;
 return data;
};

export async function addProduct(product: Omit<ProductType, "profit">) {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("products")
  .upsert({
   name: product.name,
   buying_price: Number(product.buyingPrice),
   selling_price: Number(product.sellingPrice),
   packaging_cost: Number(product.packagingCost),
   extra_cost: Number(product.extraCost),
   variants: product.variants,
  })
  .select();

 if (error)
  throw new Error(
   error.code === "23505"
    ? "A product with same name already exist"
    : "An unknown error has occurred"
  );

 return data;
}

export const updateProduct = async (
 id: string,
 product: Omit<ProductType, "id" | "profit">
) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("products")
  .update({
   name: product.name,
   buying_price: Number(product.buyingPrice),
   selling_price: Number(product.sellingPrice),
   packaging_cost: Number(product.packagingCost),
   extra_cost: Number(product.extraCost),
   variants: product.variants,
  })
  .eq("id", id)
  .select();

 if (error) throw error;
 return data;
};

export async function deleteProducts(ids: IdType[]) {
 const supabase = await createClient();
 const response = await supabase.from("products").delete().in("id", ids);

 if (response.error) throw new Error(response.error.message);

 return response;
}
