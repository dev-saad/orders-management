import { Dictionary } from "lodash";
import { Status } from "./enums/orderEnums";
import { CustomersType } from "./types/customerTypes";
import { OrdersType } from "./types/orderTypes";

export const formatOrderChartData = (groupedOrders: Dictionary<OrdersType>) => {
 return Object.entries(groupedOrders)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, orders]) => {
   const processingOrders = orders.filter(
    (order) => order.status === Status.Processing
   );
   const deliveredOrders = orders.filter(
    (order) => order.status === Status.Delivered
   );
   const canceledOrders = orders.filter(
    (order) => order.status === Status.Canceled
   );
   const returnedOrders = orders.filter(
    (order) => order.status === Status.Returned
   );
   return {
    date,
    totalOrders: {
     count: orders.length,
     totalAmount: orders.reduce((acc, order) => acc + order.total, 0),
    },
    deliveredOrders: {
     count: deliveredOrders.length,
     totalAmount: deliveredOrders.reduce((acc, order) => acc + order.total, 0),
    },
    processingOrders: {
     count: processingOrders.length,
     totalAmount: processingOrders.reduce((acc, order) => acc + order.total, 0),
    },
    canceledOrders: {
     count: canceledOrders.length,
     totalAmount: canceledOrders.reduce((acc, order) => acc + order.total, 0),
    },
    returnedOrders: {
     count: returnedOrders.length,
     totalAmount: returnedOrders.reduce((acc, order) => acc + order.total, 0),
    },
    totalSales: deliveredOrders.reduce((acc, order) => {
     return acc + order.total;
    }, 0),
    totalProfit: deliveredOrders.reduce((acc, order) => {
     return acc + order.profit;
    }, 0),
   };
  });
};

export const formatCustomerChartData = (
 groupedCustomers: Dictionary<CustomersType>
) => {
 return Object.entries(groupedCustomers)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, customers]) => ({
   date,
   customerCount: customers.length,
  }));
};
