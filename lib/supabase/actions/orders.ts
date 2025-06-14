"use server";

import { createClient } from "../server";
import { getUser } from "./user";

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

export async function getOrders() {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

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
  .eq("user_id", user.id)
  .order("created_at", { ascending: false });

 if (error) throw error;
 return data as unknown as Order[];
}

export async function deleteOrders(ids: (string | number | undefined)[]) {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

 const supabase = await createClient();
 const response = await supabase
  .from("orders")
  .delete()
  .eq("user_id", user.id)
  .in("id", ids);

 return response;
}
