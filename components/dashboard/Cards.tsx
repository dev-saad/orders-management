"use client";

import { CustomerType } from "@/lib/types/customerTypes";
import { OrderType } from "@/lib/types/orderTypes";
import { formatPrice } from "@/lib/utils";
import { endOfMonth, format, isAfter, isBefore, startOfMonth } from "date-fns";
import { groupBy } from "lodash"; // or write your own groupBy
import H3 from "../typography/H3";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "../ui/card";
import { ChartConfig } from "../ui/chart";
import Chart from "./Chart";

const Cards = ({
 orders,
 customers,
}: {
 orders: OrderType[];
 customers: CustomerType[];
}) => {
 const filterByCurrentMonth = <T extends { created_at: string }>(
  data: T[]
 ): T[] => {
  return data.filter((item) => {
   const createdAt = new Date(item.created_at);
   return (
    isAfter(createdAt, startOfMonth(new Date())) &&
    isBefore(createdAt, endOfMonth(new Date()))
   );
  });
 };
 const currentMonthOrders = filterByCurrentMonth(orders);
 const currentMonthCustomers = filterByCurrentMonth(customers);

 const groupedOrder = groupBy(currentMonthOrders, (order) =>
  format(order.created_at, "yyyy-MM-dd")
 );
 const groupedCustomer = groupBy(currentMonthCustomers, (order) =>
  format(order.created_at, "yyyy-MM-dd")
 );
 const orderChartData = Object.entries(groupedOrder)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, orders]) => ({
   date,
   orderCount: orders.length,
  }));
 const salesChartData = Object.entries(groupedOrder)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, orders]) => ({
   date,
   totalSales: orders.reduce((acc, order) => {
    const orderTotal = order.order_items.reduce((sum, item) => {
     return sum + item.product.selling_price * item.quantity;
    }, 0);
    return acc + orderTotal;
   }, 0),
  }));
 const profitChartData = Object.entries(groupedOrder)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, orders]) => ({
   date,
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
 console.log("customer", groupedCustomer);
 const customerChartData = Object.entries(groupedCustomer)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, customers]) => ({
   date,
   customerCount: customers.length,
  }));
 const totalSales = salesChartData.reduce((acc, order) => {
  return acc + order.totalSales;
 }, 0);

 const totalProfit = profitChartData.reduce((acc, order) => {
  return acc + order.totalProfit;
 }, 0);

 const chartConfig = {
  orderCount: {
   label: "Order",
   color: "var(--chart-1)",
  },
  totalProfit: {
   label: "Profit",
   color: "var(--chart-1)",
  },
  totalSales: {
   label: "Sales",
   color: "var(--chart-1)",
  },
 } satisfies ChartConfig;
 return (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
   <Card>
    <CardHeader>
     <CardDescription>Total Orders</CardDescription>
     <CardTitle>
      <H3>{currentMonthOrders.length}</H3>
     </CardTitle>
    </CardHeader>
    <CardContent>
     <Chart
      chartConfig={chartConfig}
      chartData={orderChartData}
      dataKeys={[{ key: "orderCount" }]}
      dateFormatter={(value) => format(value, "dd")}
     />
    </CardContent>
   </Card>
   <Card>
    <CardHeader>
     <CardDescription>Total Sales</CardDescription>
     <CardTitle>
      <H3>{formatPrice(totalSales)}</H3>
     </CardTitle>
    </CardHeader>
    <CardContent>
     <Chart
      chartConfig={chartConfig}
      chartData={salesChartData}
      dataKeys={[{ key: "totalSales" }]}
      dateFormatter={(value) => format(value, "dd")}
     />
    </CardContent>
   </Card>
   <Card>
    <CardHeader>
     <CardDescription>Total Profit</CardDescription>
     <CardTitle>
      <H3>{formatPrice(totalProfit)}</H3>
     </CardTitle>
    </CardHeader>
    <CardContent>
     <Chart
      chartConfig={chartConfig}
      chartData={profitChartData}
      dataKeys={[{ key: "totalProfit" }]}
      dateFormatter={(value) => format(value, "dd")}
     />
    </CardContent>
   </Card>
   <Card>
    <CardHeader>
     <CardDescription>Total Customers</CardDescription>
     <CardTitle>
      <H3>{currentMonthCustomers.length}</H3>
     </CardTitle>
    </CardHeader>
    <CardContent>
     <Chart
      chartConfig={chartConfig}
      chartData={customerChartData}
      dataKeys={[{ key: "customerCount" }]}
      dateFormatter={(value) => format(value, "dd")}
     />
    </CardContent>
   </Card>
  </div>
 );
};

export default Cards;
