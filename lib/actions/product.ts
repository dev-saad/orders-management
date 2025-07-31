import { OrderType } from "../types/orderTypes";

type TopProduct = {
 name: string;
 productId: string;
 totalQuantity: number;
 totalSold: number;
 dates: string[];
};

export function getTopProducts(
 orders: OrderType[],
 limit: number = 5
): TopProduct[] {
 const productMap = new Map<string, TopProduct>();

 for (const order of orders) {
  for (const item of order.order_items) {
   const id = item.product.id;
   if (!productMap.has(id)) {
    productMap.set(id, {
     name: "",
     productId: id,
     totalQuantity: 0,
     totalSold: 0,
     dates: [],
    });
   }

   const entry = productMap.get(id)!;
   entry.totalQuantity += item.quantity;
   entry.totalSold += item.product.selling_price * item.quantity;
   entry.name = item.product.name;
   entry.dates.push(order.created_at);
  }
 }

 return [...productMap.values()]
  .sort((a, b) => b.totalSold - a.totalSold)
  .slice(0, limit);
}
