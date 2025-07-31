import { OrderType } from "../types/orderTypes";

type TopCustomer = {
 id: string;
 name: string;
 phone: number;
 totalOrders: number;
 totalSpent: number;
 orderDates: string[];
};

export function getTopCustomers(orders: OrderType[], topN = 5): TopCustomer[] {
 const customerMap = new Map<string, TopCustomer>();

 for (const order of orders) {
  if (!order.customer) continue;

  const { id, name, phone } = order.customer;

  const amount = order.order_items.reduce((sum, item) => {
   return sum + item.quantity * item.product.selling_price;
  }, 0);

  if (!customerMap.has(id)) {
   customerMap.set(id, {
    id,
    name,
    phone,
    totalOrders: 1,
    totalSpent: amount,
    orderDates: [order.created_at],
   });
  } else {
   const existing = customerMap.get(id)!;
   existing.totalOrders += 1;
   existing.totalSpent += amount;
   existing.orderDates.push(order.created_at);
  }
 }

 return [...customerMap.values()]
  .sort((a, b) => b.totalSpent - a.totalSpent)
  .slice(0, topN);
}
