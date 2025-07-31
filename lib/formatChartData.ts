import { Dictionary } from "lodash";
import { CustomerType } from "./types/customerTypes";
import { OrderType } from "./types/orderTypes";

export const formatOrderChartData = (
 groupedOrders: Dictionary<OrderType[]>
) => {
 return Object.entries(groupedOrders)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, orders]) => ({
   date,
   orderCount: orders.length,
   totalSales: orders.reduce((acc, order) => {
    const orderTotal = order.order_items.reduce((sum, item) => {
     return sum + item.product.selling_price * item.quantity;
    }, 0);
    return acc + orderTotal;
   }, 0),
   totalProfit: orders.reduce((acc, order) => {
    const orderProfit = order.order_items.reduce((sum, item) => {
     const profit =
      item.product.selling_price -
      item.product.buying_price -
      item.product.packaging_cost -
      item.product.extra_cost;
     return sum + profit * item.quantity;
    }, 0);
    return acc + orderProfit;
   }, 0),
  }));
};

export const customerChartData = (
 groupedCustomers: Dictionary<CustomerType[]>
) => {
 return Object.entries(groupedCustomers)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, customers]) => ({
   date,
   customerCount: customers.length,
  }));
};
