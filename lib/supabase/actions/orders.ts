"use server";

import { Status } from "@/lib/enums/orderEnums";
import { IdType } from "@/lib/types";
import { OrderType } from "@/lib/types/orderTypes";
import { createClient } from "../server";

export async function createOrder({
 customerId,
 products,
 status,
}: {
 customerId: string;
 products: { productId: string; quantity: number }[];
 status: Status;
}) {
 const supabase = await createClient();
 const { data: order, error: orderError } = await supabase
  .from("orders")
  .insert({ customer_id: customerId, status })
  .select()
  .single();

 if (orderError) throw new Error(orderError.message);

 const orderItems = products.map((p) => ({
  order_id: order.id,
  product_id: p.productId,
  quantity: p.quantity,
 }));

 const { error: itemsError } = await supabase
  .from("order_items")
  .insert(orderItems);

 if (itemsError) throw new Error(itemsError.message);

 return order;
}

export const getOrders = async ({ searchTerm = "", dateRange = "" }) => {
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
   status,
   order_items (
     quantity,
     product:product_id (id, name, selling_price)
   )
   `
 );

 query = query
  .or(
   `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`,
   { referencedTable: "customers" }
  )
  .order("created_at", { ascending: false });
 // Conditionally add date filters
 if (!!dateRange) {
  query = query.gte("created_at", dateRange[0]).lte("created_at", dateRange[1]);
 }

 const { data, error } = await query;
 if (error) throw error;
 return data as unknown as OrderType[];
};

export async function deleteOrders(ids: IdType[]) {
 const supabase = await createClient();
 const response = await supabase.from("orders").delete().in("id", ids);

 return response;
}

export const updateOrder = async (id: string, order: object) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("orders")
  .update(order)
  .eq("id", id)
  .select();

 if (error) throw new Error(error.message);
 return data;
};
