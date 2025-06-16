"use server";

import { IdType } from "@/lib/types";
import { createClient } from "../server";
import { getUser } from "./user";

export type OrderType = {
 id: string;
 created_at: string;
 customer: {
  id: string;
  name: string;
  phone: number;
  address?: string;
  city: string;
 };
 order_items: [
  {
   product: {
    id: string;
    name: string;
    selling_price: number;
   };
   quantity: number;
  }
 ];
};

export async function createOrder({
 customerId,
 products,
}: {
 customerId: string;
 products: { productId: string; quantity: number }[];
}) {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

 const supabase = await createClient();
 const { data: order, error: orderError } = await supabase
  .from("orders")
  .insert({ customer_id: customerId, user_id: user.id })
  .select()
  .single();

 if (orderError) throw new Error(orderError.message);

 const orderItems = products.map((p) => ({
  order_id: order.id,
  product_id: p.productId,
  quantity: p.quantity,
  user_id: user.id,
 }));

 const { error: itemsError } = await supabase
  .from("order_items")
  .insert(orderItems);

 if (itemsError) throw new Error(itemsError.message);

 return order;
}

export const getOrders = async ({ searchTerm = "", dateRange = "" }) => {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");
 //  const date = new Date(),
 //   y = date.getFullYear(),
 //   m = date.getMonth();
 //  const firstDay = new Date(y, m, 1);
 //  const lastDay = new Date(y, m + 1, 0);

 const supabase = await createClient();
 let query = supabase.from("orders").select(
  `
   id,
   created_at,
   customer:customers!inner (id, name, phone, address, city),
   order_items (
     quantity,
     product:product_id (id, name, selling_price)
   )
   `
 );

 //  // Conditionally add date filters
 //  if (dateRange && dateRange[0]) {
 //   query = query.gte("created_at", dateRange[0]);
 //  }
 //  if (dateRange && dateRange[1]) {
 //   query = query.lte("created_at", dateRange[1]);
 //  }

 query = query
  .or(
   `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`,
   { referencedTable: "customers" }
  )
  .order("created_at", { ascending: false });

 const { data, error } = await query;
 if (error) throw error;
 return data as unknown as OrderType[];
};

export async function deleteOrders(ids: IdType[]) {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

 const supabase = await createClient();
 const response = await supabase.from("orders").delete().in("id", ids);

 return response;
}
