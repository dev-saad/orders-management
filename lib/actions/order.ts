import { Status } from "../enums/orderEnums";
import type { OrderRow, OrdersType } from "../types/orderTypes";

type HighestOrder = {
 id: string;
 price: number;
};

type LowestOrder = {
 id: string;
 price: number;
};

type ordersType = {
 total: number;
 orders: OrderRow[];
 amount: number;
};

export type OrdersByUser = {
 id?: string; // if available
 email: string;
 name: string;
 totalOrders: ordersType;
 processingOrders: ordersType;
 deliveredOrders: ordersType;
 returnedOrders: ordersType;
 canceledOrders: ordersType;
 highestOrderPrice: HighestOrder;
 lowestOrderPrice: LowestOrder;
};

export function getOrdersByUsers(orders: OrdersType): OrdersByUser[] {
 const map = new Map<string, OrdersByUser>();

 for (const order of orders) {
  const orderTotal = order.order_items.reduce(
   (sum, it) => sum + (it.total ?? 0),
   0
  );

  const id = order.user?.id;
  const email = order.user?.email?.trim() ?? `guest-${order.id}`;
  const name =
   (order.user?.first_name ?? "") + " " + (order.user?.last_name ?? "");
  const summary: OrderRow = order;
  const status = (order as { status?: string }).status ?? "";

  // Helper to get or create a status group
  function getOrCreateStatusGroup(
   user: OrdersByUser,
   key: keyof OrdersByUser
  ): ordersType {
   if (!user[key]) {
    //@ts-expect-error key error
    user[key] = { total: 0, orders: [], amount: 0 };
   }
   //@ts-expect-error key error
   return user[key];
  }

  if (!map.has(email)) {
   // Initialize all status groups
   const processingOrders: ordersType = { total: 0, orders: [], amount: 0 };
   const deliveredOrders: ordersType = { total: 0, orders: [], amount: 0 };
   const returnedOrders: ordersType = { total: 0, orders: [], amount: 0 };
   const canceledOrders: ordersType = { total: 0, orders: [], amount: 0 };

   // Place the order in the correct status group
   if (status === Status.Processing) {
    processingOrders.total = 1;
    processingOrders.orders = [summary];
    processingOrders.amount = orderTotal;
   } else if (status === Status.Delivered) {
    deliveredOrders.total = 1;
    deliveredOrders.orders = [summary];
    deliveredOrders.amount = orderTotal;
   } else if (status === Status.Returned) {
    returnedOrders.total = 1;
    returnedOrders.orders = [summary];
    returnedOrders.amount = orderTotal;
   } else if (status === Status.Canceled) {
    canceledOrders.total = 1;
    canceledOrders.orders = [summary];
    canceledOrders.amount = orderTotal;
   }

   // Total orders group
   const totalOrders: ordersType = {
    total: 1,
    orders: [summary],
    amount: orderTotal,
   };

   map.set(email, {
    id,
    email,
    name,
    totalOrders,
    processingOrders,
    deliveredOrders,
    returnedOrders,
    canceledOrders,
    highestOrderPrice: { id: order.id, price: orderTotal },
    lowestOrderPrice: { id: order.id, price: orderTotal },
   });
  } else {
   const existing = map.get(email)!;

   // Add to totalOrders
   existing.totalOrders.total += 1;
   existing.totalOrders.orders.push(summary);
   existing.totalOrders.amount += orderTotal;

   // Add to the correct status group
   let statusKey: keyof OrdersByUser | null = null;
   if (status === Status.Processing) statusKey = "processingOrders";
   else if (status === Status.Delivered) statusKey = "deliveredOrders";
   else if (status === Status.Returned) statusKey = "returnedOrders";
   else if (status === Status.Canceled) statusKey = "canceledOrders";

   if (statusKey) {
    const group = getOrCreateStatusGroup(existing, statusKey) as ordersType;
    group.total += 1;
    group.orders.push(summary);
    group.amount += orderTotal;
   }

   // Update highest/lowest order price
   if (
    !existing.highestOrderPrice ||
    orderTotal > existing.highestOrderPrice.price
   ) {
    existing.highestOrderPrice = { id: order.id, price: orderTotal };
   }
   if (
    !existing.lowestOrderPrice ||
    orderTotal < existing.lowestOrderPrice.price
   ) {
    existing.lowestOrderPrice = { id: order.id, price: orderTotal };
   }
  }
 }

 // Sort by totalOrders.amount descending
 const result = Array.from(map.values()).sort(
  (a, b) => b.totalOrders.amount - a.totalOrders.amount
 );

 return result;
}
