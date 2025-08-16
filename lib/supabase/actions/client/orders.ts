// import { Status } from "@/lib/enums/orderEnums";
// import { IdType } from "@/lib/types";
// import { OrderType } from "@/lib/types/orderTypes";
// import { ProductType } from "@/lib/types/productTypes";
// import { supabase } from "../../client";

// export const getOrderById = async (id: string) => {
//  const { data, error } = await supabase
//   .from("orders")
//   .select(
//    `
//      id,
//      created_at,
//      status,
//      delivery_address,
//      delivery_city,
//      customer:customers!inner (id, name, phone, address, city),
//      order_items (
//        id,
//        quantity,
//        product:product_id (id, name, selling_price),
//        variants
//      )
//      `
//   )
//   .eq("id", id)
//   .single();

//  if (error) throw error;
//  return data as unknown as OrderType;
// };

// export async function createOrder({
//  customerId,
//  products,
//  status,
//  deliveryAddress,
//  deliveryCity,
// }: {
//  customerId: string;
//  products: {
//   productId: ProductType["id"];
//   quantity: number;
//   variants?: object;
//  }[];
//  status: Status;
//  deliveryAddress: string;
//  deliveryCity: string;
// }) {
//  console.log("Creating order:", {
//   customerId,
//   products,
//   status,
//   deliveryAddress,
//   deliveryCity,
//  });
//  const { data: order, error: orderError } = await supabase
//   .from("orders")
//   .insert({
//    customer_id: customerId,
//    status,
//    delivery_city: deliveryCity,
//    delivery_address: deliveryAddress,
//   })
//   .select()
//   .single();

//  if (orderError) throw new Error(orderError.message);

//  const orderItems = products.map((p) => ({
//   order_id: order.id,
//   product_id: p.productId,
//   quantity: p.quantity,
//   variants: p.variants,
//  }));

//  const { error: itemsError } = await supabase
//   .from("order_items")
//   .insert(orderItems);

//  if (itemsError) throw new Error(itemsError.message);

//  //  return order;
// }

// export async function deleteOrders(ids: IdType[]) {
//  const { data, error } = await supabase.from("orders").delete().in("id", ids);

//  if (error) throw error;
//  return data;
// }

// export const updateOrder = async (
//  id: string,
//  order: {
//   status?: string;
//   products?: {
//    id?: string | undefined;
//    productId: string;
//    quantity: string | number;
//    variants?: object[];
//   }[];
//  }
// ) => {
//  if (order.products) {
//   const { error: deleteError } = await supabase
//    .from("order_items")
//    .delete()
//    .eq("order_id", id);
//   if (deleteError) throw new Error(deleteError.message);

//   const orderItems = order?.products?.map((p) => ({
//    id: p.id ?? crypto.randomUUID(),
//    order_id: id,
//    product_id: p.productId,
//    quantity: p.quantity,
//    variants: p.variants,
//   }));

//   const { error: itemsError } = await supabase
//    .from("order_items")
//    .upsert(orderItems);

//   if (itemsError) throw new Error(itemsError.message);
//  }
//  if (order.status) {
//   const { data, error } = await supabase
//    .from("orders")
//    .update({
//     status: order.status,
//    })
//    .eq("id", id)
//    .select();
//   if (error) throw new Error(error.message);
//   return data;
//  }
// };
