import { OrdersType } from "../types/orderTypes";

type TopProduct = {
 name: string;
 productId: string;
 productCode: string;
 totalQuantity: number;
 totalSold: number;
 dates: string[];
};

export function getTopProducts(orders: OrdersType): TopProduct[] {
 const productMap = new Map<string, TopProduct>();

 for (const order of orders) {
  for (const item of order.order_items) {
   const id = item?.product?.id as string;
   if (!productMap.has(id)) {
    productMap.set(id, {
     name: "",
     productId: id,
     productCode: "",
     totalQuantity: 0,
     totalSold: 0,
     dates: [],
    });
   }
   if (item.product) {
    const entry = productMap.get(id)!;
    entry.totalQuantity += item.quantity;
    entry.totalSold += item.total;
    entry.name =
     item.product.name +
     // @ts-expect-error variant have option_name
     (item.variants?.map((variant) => ` (${variant?.option_name})`) ?? "");
    entry.dates.push(order.created_at);
    entry.productCode = item.product.product_code || "";
   }
  }
 }

 return [...productMap.values()].sort((a, b) => b.totalSold - a.totalSold);
}
