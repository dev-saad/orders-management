"use server";

import { Status } from "@/lib/enums/orderEnums";
import {
 syncWooStockForItems,
 syncWooStockForOrderIds,
} from "@/lib/server/woocommerce/push"; // 👈 new reusable helper
import { Json } from "@/lib/types/database";
import { OrderRow } from "@/lib/types/orderTypes";
import { ProductType } from "@/lib/types/productTypes";
import { customFormatChecker, ORDER_INVOICE_RE } from "@/lib/utils";
import crypto from "crypto";
import { createClient } from "../../server";

const ordersData = `
  id,
  invoice,
  delivery_address,
  delivery_city,
  delivery_city_id,
  delivery_area,
  delivery_area_id,
  status,
  total,
  profit,
  created_at,
  delivery_charge,
  discount,
  subtotal,
  paid,
  due,
  steadfast_id,
  note,
  customer:customers (id, name, phone, alternative_phone, address, city),
  order_items (
    id,
    quantity,
    product:product_id (id, product_code, name, selling_price, buying_price, packaging_cost, extra_cost, in_stock),
    variants,
    selling_price,
    total,
    profit
  )
`;

export const getOrders = async ({
 searchTerm = "",
 dateRange = { from: "", to: "" },
 status,
 page = 1,
 pageSize = 40,
}: {
 status?: Status;
 searchTerm?: string;
 dateRange?: { from: string; to: string };
 page?: number;
 pageSize?: number;
}) => {
 const supabase = await createClient();

 const noPaging = page <= 0 || pageSize <= 0;
 const fromItem = (page - 1) * pageSize;
 const toItem = fromItem + pageSize - 1;

 let query = supabase
  .from("orders")
  .select(ordersData, { count: "estimated" })
  .order("invoice", { ascending: false });

 if (customFormatChecker(ORDER_INVOICE_RE, searchTerm)) {
  query = query.eq("invoice", searchTerm.toUpperCase());
 } else {
  query = query.or(
   `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`,
   { referencedTable: "customers" }
  );
 }

 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", new Date(dateRange.from).toISOString())
   .lte("created_at", new Date(dateRange.to).toISOString());
 }

 if (!!status) {
  query = query.eq("status", status);
 }

 if (!noPaging) {
  query = query.range(fromItem, toItem);
 }

 const { data, count, error } = await query;
 if (error) throw error;

 const total = count ?? data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSize));

 return { rows: data ?? [], total, totalPages };
};

export const getOrderById = async (id: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .select(ordersData)
  .eq("id", id)
  .single();

 if (error) throw error;
 return data;
};

export const getBulkOrdersById = async (id: string[]) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .select(ordersData)
  .in("id", id);

 if (error) throw error;
 return data;
};

export async function deleteOrders(ids: string[]) {
 const supabase = await createClient();

 // snapshot affected items BEFORE delete (so we know which products/variants to sync after)
 const { data: snapshot, error: snapErr } = await supabase
  .from("order_items")
  .select("product_id, variants")
  .in("order_id", ids);
 if (snapErr) throw snapErr;

 const { data, error } = await supabase.from("orders").delete().in("id", ids);
 if (error)
  throw new Error(
   error.message ?? "There seems to be a problem. Please try again later"
  );

 // push stock after triggers have adjusted it
 try {
  const slim =
   (snapshot ?? []).map((r) => ({
    product_id: r.product_id as string,
    variants: (r.variants as Json[] | null) ?? null,
   })) ?? [];
  if (slim.length) await syncWooStockForItems(slim);
 } catch {
  /* keep order delete success even if Woo update fails */
 }

 return data;
}

export const updateOrder = async (
 id: string,
 order: {
  status?: OrderRow["status"];
  deliveryAddress: string;
  deliveryCity: string;
  customerId: string;
  products?: {
   id?: string | undefined;
   productId: string;
   quantity: number | undefined;
   variants?: Json[];
  }[];
 }
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({
   customer_id: order.customerId,
   delivery_address: order.deliveryAddress,
   delivery_city: order.deliveryCity,
   status: order.status,
  })
  .eq("id", id)
  .select();

 if (error) throw new Error(error.message);

 if (order.products) {
  const { error: deleteError } = await supabase
   .from("order_items")
   .delete()
   .eq("order_id", id);
  if (deleteError) throw new Error(deleteError.message);

  const orderItems =
   order?.products?.map((p) => ({
    id: p.id ?? crypto.randomUUID(),
    order_id: id,
    product_id: p.productId,
    quantity: p.quantity,
    variants: p.variants,
   })) ?? [];

  const { error: itemsError } = await supabase
   .from("order_items")
   .upsert(orderItems);
  if (itemsError) throw new Error(itemsError.message);

  // sync stock for items we just wrote
  try {
   await syncWooStockForItems(
    orderItems.map((i) => ({
     product_id: i.product_id,
     variants: i.variants ?? null,
    }))
   );
  } catch {
   /* don't block UI if Woo hiccups */
  }
 } else if (order.status) {
  // status-only change can also affect stock → sync everything in this order
  try {
   await syncWooStockForOrderIds([id]);
  } catch {}
 }

 return data;
};

export async function upsertOrder({
 id,
 customerId,
 products,
 status,
 deliveryAddress,
 deliveryCity,
 deliveryCharge,
 discount,
 paid,
 deliveryCityId,
 deliveryArea,
 deliveryAreaId,
 note,
}: {
 id?: string;
 customerId: string;
 products: {
  id?: string | undefined;
  productId: ProductType["id"];
  quantity: number;
  variants?: Json[];
 }[];
 status: OrderRow["status"];
 deliveryAddress: string;
 deliveryCity: string;
 deliveryCityId: number;
 deliveryArea: string | null;
 deliveryAreaId: number | null;
 deliveryCharge: number;
 discount: number;
 paid: number;
 note?: string;
}) {
 const supabase = await createClient();

 const orderPayload = {
  ...(id ? { id } : null),
  customer_id: customerId,
  status,
  delivery_city: deliveryCity,
  delivery_city_id: deliveryCityId,
  delivery_area: deliveryArea,
  delivery_area_id: deliveryAreaId,
  delivery_address: deliveryAddress,
  delivery_charge: deliveryCharge,
  discount,
  paid,
  note,
 };

 const { data: order, error: orderError } = await supabase
  .from("orders")
  .upsert(orderPayload)
  .select()
  .single();
 if (orderError) throw new Error(orderError.message);

 // replace items
 const { error: deleteError } = await supabase
  .from("order_items")
  .delete()
  .eq("order_id", order.id);
 if (deleteError) throw new Error(deleteError.message);

 const orderItems = products.map((p) => ({
  id: p.id ?? crypto.randomUUID(),
  order_id: order.id as string,
  product_id: p.productId as string,
  quantity: p.quantity,
  variants: p.variants ?? null,
 }));

 const { error: itemsError } = await supabase
  .from("order_items")
  .upsert(orderItems);
 if (itemsError) throw new Error(itemsError.message);

 // push stock for the items in this order
 try {
  await syncWooStockForItems(
   orderItems.map((i) => ({ product_id: i.product_id, variants: i.variants }))
  );
 } catch {
  /* ignore Woo error here */
 }

 return order;
}

export const updateOrderStatus = async (
 id: string,
 status: OrderRow["status"]
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({ status })
  .eq("id", id)
  .select();
 if (error) throw new Error(error.message);

 // status changes can adjust stock via triggers → sync
 try {
  await syncWooStockForOrderIds([id]);
 } catch {}

 return data;
};

export const updateBulkOrderStatus = async (
 id: string[],
 status: OrderRow["status"]
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({ status })
  .in("id", id)
  .select();
 if (error) throw new Error(error.message);

 // sync all touched orders
 try {
  await syncWooStockForOrderIds(id);
 } catch {}

 return data;
};

export const updateOrderSteadfastId = async (
 id: string,
 steadfast_id: number
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({ steadfast_id })
  .eq("id", id)
  .select();
 if (error) throw new Error(error.message);

 // (Usually no stock change here; skip to avoid extra Woo calls)
 // If you really want to force-sync anyway, uncomment:
 // try { await syncWooStockForOrderIds([id]); } catch {}

 return data;
};
