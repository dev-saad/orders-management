"use server";

import { IdType } from "@/lib/types";
import { createClient } from "../server";

export type ProductType = {
 id: string;
 productName: string;
 buyingPrice: string;
 sellingPrice: string;
 packagingCost: string;
 extraCost?: string | undefined;
};

export async function getProducts({ searchTerm = "", dateRange = "" }) {
 const supabase = await createClient();
 let query = supabase.from("products").select("*");

 query = query
  .or(`name.ilike.%${searchTerm}%`)
  .order("created_at", { ascending: false });
 // Conditionally add date filters
 if (!!dateRange) {
  query = query.gte("created_at", dateRange[0]).lte("created_at", dateRange[1]);
 }

 const { data, error } = await query;

 if (error) throw error;
 return data;
}

export async function addProduct(product: ProductType) {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("products")
  .upsert({
   name: product.productName,
   buying_price: Number(product.buyingPrice),
   selling_price: Number(product.sellingPrice),
   packaging_cost: Number(product.packagingCost),
   extra_cost: Number(product.extraCost),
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

export async function deleteProducts(ids: IdType[]) {
 const supabase = await createClient();
 const response = await supabase.from("products").delete().in("id", ids);

 if (response.error) throw new Error(response.error.message);

 return response;
}
