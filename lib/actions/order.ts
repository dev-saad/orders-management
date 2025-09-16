// /lib/actions/order.ts
import type { OrderRow, OrdersType } from "../types/orderTypes";

type HighestOrder = {
 id: string;
 price: number;
};

type LowestOrder = {
 id: string;
 price: number;
};

export type OrdersByUser = {
 id?: string; // if available
 email: string;
 orders: OrderRow[];
 totalOrders: number;
 totalAmount: number;
 highestOrderPrice: HighestOrder;
 lowestOrderPrice: LowestOrder;

 // New status counters
 processingOrders: number;
 deliveredOrders: number;
 returnedOrders: number;
 canceledOrders: number;
};

/**
 * Aggregate orders by user (email).
 *
 * Returns an array of OrdersByUser sorted by totalAmount desc.
 *
 * - Groups orders by user.email when available.
 * - For orders without user.email, falls back to `guest-{order.id}` so they are still tracked.
 * - Each user's `orders` array contains the full OrderRow (you already use that).
 * - Computes totalOrders, totalAmount, highestOrderPrice, lowestOrderPrice,
 *   and counts for processing/delivered/returned/canceled orders.
 */
export function getOrdersByUsers(orders: OrdersType): OrdersByUser[] {
 const map = new Map<string, OrdersByUser>();

 for (const order of orders) {
  // compute order total from items (keeps same logic as your other helpers)
  const orderTotal = order.order_items.reduce(
   (sum, it) => sum + (it.total ?? 0),
   0
  );

  const id = order.user?.id;
  const email = order.user?.email?.trim() ?? `guest-${order.id}`;

  const summary: OrderRow = order;

  // Get the order status as string (safe-check). We expect one of:
  // "PROCESSING" | "DELIVERED" | "RETURNED" | "CANCELED"
  const status = (order as { status?: string }).status ?? "";

  if (!map.has(email)) {
   // initialize counters: set to 1 for the current order's status
   const processingOrders = status === "PROCESSING" ? 1 : 0;
   const deliveredOrders = status === "DELIVERED" ? 1 : 0;
   const returnedOrders = status === "RETURNED" ? 1 : 0;
   const canceledOrders = status === "CANCELED" ? 1 : 0;

   map.set(email, {
    id,
    email,
    orders: [summary],
    totalOrders: 1,
    totalAmount: orderTotal,
    highestOrderPrice: { id: order.id, price: orderTotal },
    lowestOrderPrice: { id: order.id, price: orderTotal },

    // status counters
    processingOrders,
    deliveredOrders,
    returnedOrders,
    canceledOrders,
   });
  } else {
   const existing = map.get(email)!;
   existing.orders.push(summary);
   existing.totalOrders += 1;
   existing.totalAmount += orderTotal;

   // update highest order if needed
   if (
    !existing.highestOrderPrice ||
    orderTotal > existing.highestOrderPrice.price
   ) {
    existing.highestOrderPrice = { id: order.id, price: orderTotal };
   }

   // update lowest order if needed
   if (
    !existing.lowestOrderPrice ||
    orderTotal < existing.lowestOrderPrice.price
   ) {
    existing.lowestOrderPrice = { id: order.id, price: orderTotal };
   }

   // update status counters
   if (status === "PROCESSING") existing.processingOrders += 1;
   else if (status === "DELIVERED") existing.deliveredOrders += 1;
   else if (status === "RETURNED") existing.returnedOrders += 1;
   else if (status === "CANCELED") existing.canceledOrders += 1;
  }
 }

 // Convert map to array and sort by totalAmount descending (top users first)
 const result = Array.from(map.values()).sort(
  (a, b) => b.totalAmount - a.totalAmount
 );

 return result;
}
