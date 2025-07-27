import { OrderType } from "../types/orderTypes";

export function getTopProducts(orders: OrderType[]) {
 const productMap = new Map<
  string,
  {
   name: string;
   productId: string;
   totalQuantity: number;
   totalSold: number;
   dates: string[];
  }
 >();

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

 const sorted = [...productMap.values()].sort(
  (a, b) => b.totalQuantity - a.totalQuantity
 );

 // Get top 5
 return sorted.slice(0, 5).map((p) => ({
  name: p.name,
  productId: p.productId,
  totalQuantity: p.totalQuantity,
  totalSold: p.totalSold,
  latestSaleDate: p.dates.sort(
   (a, b) => new Date(b).getTime() - new Date(a).getTime()
  )[0],
 }));
}
