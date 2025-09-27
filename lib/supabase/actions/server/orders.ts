"use server";

import {
 syncWooStockForItems,
 syncWooStockForOrderIds,
} from "@/lib/api/server/woocommerce/push"; // 👈 new reusable helper
import { ordersData } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { Json } from "@/lib/types/database";
import { OrderRow, OrdersType } from "@/lib/types/orderTypes";
import { ProductRow } from "@/lib/types/productTypes";
import { customFormatChecker, ORDER_INVOICE_RE } from "@/lib/utils";
import crypto from "crypto";
import { DateRange } from "react-day-picker";
import { createClient } from "../../server";

export const getOrders = async ({
 searchTerm = "",
 dateRange = { from: undefined, to: undefined },
 status,
 page = 1,
 pageSize = 12,
 toBeFetchData,
 user,
 noPaging,
}: {
 status?: Status;
 searchTerm?: string;
 dateRange?: DateRange;
 page?: number;
 pageSize?: number;
 toBeFetchData?: string;
 user?: string;
 noPaging?: boolean;
}) => {
 const supabase = await createClient();

 // Decide noPaging from raw values
 const rawPage = Number(page);
 const rawPageSize = Number(pageSize);

 // Clamp only when paging
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 12
  : Math.max(1, Math.min(1000, rawPageSize || 12));

 const fromItem = (pageN - 1) * pageSizeN;
 const toItem = fromItem + pageSizeN - 1;

 let query = supabase
  .from("orders")
  .select(toBeFetchData || ordersData, { count: "estimated" })
  // stable ordering avoids rows “sliding” between pages
  .order("invoice", { ascending: false, nullsFirst: false })
  .order("id", { ascending: false });

 // Search only when there is a term
 const term = (searchTerm ?? "").trim();
 if (term.length > 0) {
  if (customFormatChecker(ORDER_INVOICE_RE, term)) {
   query = query.eq("invoice", term.toUpperCase());
  } else {
   // keep your referencedTable OR on customers
   query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%`, {
    referencedTable: "customers",
   });
  }
 }

 // Date bounds independently
 if (dateRange?.from) {
  query = query.gte("created_at", new Date(dateRange.from).toISOString());
 }
 if (dateRange?.to) {
  query = query.lte("created_at", new Date(dateRange.to).toISOString());
 }

 if (!!user) {
  query = query.eq("user_id", user);
 }

 // Status filter (keep exact behavior; guard undefined)
 if (!!status) {
  query = query.eq("status", status);
 }

 // Pagination window only when enabled
 if (!noPaging) {
  query = query.range(fromItem, toItem); // inclusive
 }

 const { data, count, error } = await query;
 if (error) {
  new Error(error.message);
  return {
   rows: [],
   total: 0,
   totalPages: 1,
  };
 }

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 return { rows: (data ?? []) as unknown as OrdersType, total, totalPages };
};

export const getOrderById = async (id: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .select(ordersData)
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as OrderRow;
};

export const getBulkOrdersById = async (
 id: string[],
 toBeFetchData?: string
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .select(toBeFetchData || ordersData)
  .in("id", id);

 if (error) throw error;
 return data as unknown as OrdersType;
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
  productId: ProductRow["id"];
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
  .select("id")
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
  .eq("id", id);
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
  .in("id", id);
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
  .eq("id", id);
 if (error) throw new Error(error.message);

 // (Usually no stock change here; skip to avoid extra Woo calls)
 // If you really want to force-sync anyway, uncomment:
 // try { await syncWooStockForOrderIds([id]); } catch {}

 return data;
};

export const updatePrintedBulk = async (id: string[], printed: boolean) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({ printed })
  .in("id", id);

 if (error) throw new Error(error.message);
 return data;
};

export const updatePaid = async (id: string, paid: number) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("orders")
  .update({ paid })
  .eq("id", id)
  .single();

 if (error) throw new Error(error.message);
 return data;
};

export async function fetchHourlyOrders(dateRange: DateRange, user?: string) {
 const supabase = await createClient();

 const { data, error } = await supabase.rpc("get_order_stats_hourly", {
  from_date: dateRange.from?.toString() as string,
  to_date: dateRange.to?.toString() as string,
  // @ts-expect-error user id null
  user_id: user ?? null,
 });

 if (error) {
  console.error("Error fetching order stats:", error);
  return [];
 }

 return data;
}
