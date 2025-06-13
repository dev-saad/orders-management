"use server";

import { createClient } from "../server";

export type ProductType = {
 name: string;
 buying_price: number;
 selling_price: number;
};

export async function getProducts() {
 const supabase = await createClient();
 const { data, error } = await supabase.from("products").select("*");
 if (error) throw error;
 return data;
}

export async function addProduct(product: ProductType) {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("products")
  .insert([product])
  .select()
  .single();
 if (error) throw error;
 return data;
}
