"use server";

import { Status } from "@/lib/enums/orderEnums";
import { IdType } from "@/lib/types";
import { OrderType } from "@/lib/types/orderTypes";
import { ProductType } from "@/lib/types/productTypes";
import { createClient } from "../../server";

export const getOrders = async ({
 searchTerm = "",
 dateRange = { from: "", to: "" },
 status = "",
}) => {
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
   status,
   delivery_address,
   delivery_city,
   customer:customers!inner (id, name, phone, address, city),
   total,
   order_items (
     id,
     quantity,
     product:product_id (id, name, selling_price, buying_price, packaging_cost, extra_cost),
     variants
   )
   `
 );

 query = query.or(
  `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`,
  { referencedTable: "customers" }
 );
 // Conditionally add date filters
 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", dateRange.from)
   .lte("created_at", dateRange.to);
 }

 if (!!status) {
  query = query.eq("status", status);
 }

 const { data, error } = await query.order("created_at", { ascending: false });
 if (error) throw error;
 return data as unknown as OrderType[];
};

export const getOrderById = async (id: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .select(
   `
     id,
     created_at,
     status,
     delivery_address,
     delivery_city,
     total,
     customer:customers!inner (id, name, phone, address, city),
     order_items (
       id,
       quantity,
       product:product_id (id, name, selling_price),
       variants
     )
     `
  )
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as OrderType;
};

export async function createOrder({
 customerId,
 products,
 status,
 deliveryAddress,
 deliveryCity,
}: {
 customerId: string;
 products: {
  productId: ProductType["id"];
  quantity: number;
  variants?: object;
 }[];
 status: Status;
 deliveryAddress: string;
 deliveryCity: string;
}) {
 const supabase = await createClient();

 console.log("Creating order:", {
  customerId,
  products,
  status,
  deliveryAddress,
  deliveryCity,
 });
 const { data: order, error: orderError } = await supabase
  .from("orders")
  .insert({
   customer_id: customerId,
   status,
   delivery_city: deliveryCity,
   delivery_address: deliveryAddress,
  })
  .select()
  .single();

 if (orderError) throw new Error(orderError.message);

 const orderItems = products.map((p) => ({
  order_id: order.id,
  product_id: p.productId,
  quantity: p.quantity,
  variants: p.variants,
 }));

 const { error: itemsError } = await supabase
  .from("order_items")
  .insert(orderItems);

 if (itemsError) throw new Error(itemsError.message);

 //  return order;
}

export async function deleteOrders(ids: IdType[]) {
 const supabase = await createClient();

 const { data, error } = await supabase.from("orders").delete().in("id", ids);

 if (error) throw error;
 return data;
}

export const updateOrder = async (
 id: string,
 order: {
  status?: string;
  products?: {
   id?: string | undefined;
   productId: string;
   quantity: string | number;
   variants?: object[];
  }[];
 }
) => {
 const supabase = await createClient();

 if (order.products) {
  const { error: deleteError } = await supabase
   .from("order_items")
   .delete()
   .eq("order_id", id);
  if (deleteError) throw new Error(deleteError.message);

  const orderItems = order?.products?.map((p) => ({
   id: p.id ?? crypto.randomUUID(),
   order_id: id,
   product_id: p.productId,
   quantity: p.quantity,
   variants: p.variants,
  }));

  const { error: itemsError } = await supabase
   .from("order_items")
   .upsert(orderItems);

  if (itemsError) throw new Error(itemsError.message);
 }
 if (order.status) {
  const { data, error } = await supabase
   .from("orders")
   .update({
    status: order.status,
   })
   .eq("id", id)
   .select();
  if (error) throw new Error(error.message);
  return data;
 }
};
