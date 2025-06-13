"use server";

import { createClient } from "../server";

type Order = {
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
 const supabase = await createClient();
 const { data: order, error: orderError } = await supabase
  .from("orders")
  .insert({ customer_id: customerId })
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

export async function getOrders() {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("orders")
  .select(
   `
     id,
     created_at,
     customer:customer_id (id, name, phone, address, city),
     order_items (
       quantity,
       product:product_id (id, name, selling_price)
     )
   `
  )
  .order("created_at", { ascending: false });

 if (error) throw error;
 return data as unknown as Order[];
}
