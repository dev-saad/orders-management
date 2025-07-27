"use client";

import {
 Table,
 TableBody,
 TableCaption,
 TableCell,
 TableFooter,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { getTopProducts } from "@/lib/actions/product";
import { Status } from "@/lib/enums/orderEnums";
import { CustomerType } from "@/lib/types/customerTypes";
import { OrderType } from "@/lib/types/orderTypes";
import { formatPrice } from "@/lib/utils";
import { endOfMonth, format, isAfter, isBefore, startOfMonth } from "date-fns";
import { groupBy } from "lodash"; // or write your own groupBy
import H3 from "../../global/typography/H3";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "../../ui/card";
import { ChartConfig } from "../../ui/chart";
import Chart from "./Chart";

const Overview = ({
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
 const currentMonthOrders = filterByCurrentMonth(orders).filter(
  (order) => order.status === Status.Delivered
 );
 const currentMonthCustomers = filterByCurrentMonth(customers);
 const topProducts = getTopProducts(currentMonthOrders);
 console.log(currentMonthOrders);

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
  customerCount: {
   label: "Customer",
   color: "var(--chart-1)",
  },
 } satisfies ChartConfig;
 return (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
   <Card>
    <CardHeader>
     <CardDescription>Completed Orders</CardDescription>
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
     <CardDescription>New Customers</CardDescription>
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
   <Card className="sm:col-span-2">
    <CardHeader>
     <CardDescription>Top 5 products</CardDescription>
    </CardHeader>
    <CardContent>
     <Table>
      <TableCaption>
       Top sold product in {format(new Date(), "LLLL")}
      </TableCaption>
      <TableHeader>
       <TableRow>
        <TableHead className="w-[100px]">Id</TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Quantity</TableHead>
        <TableHead className="text-right">Total</TableHead>
       </TableRow>
      </TableHeader>
      <TableBody>
       {topProducts.map((product) => (
        <TableRow key={product.productId}>
         <TableCell className="font-medium">
          #{product.productId.slice(0, 3)}...{product.productId.slice(-3)}
         </TableCell>
         <TableCell>{product.name}</TableCell>
         <TableCell>{product.totalQuantity}</TableCell>
         <TableCell className="text-right">
          {formatPrice(product.totalSold)}
         </TableCell>
        </TableRow>
       ))}
      </TableBody>
      <TableFooter>
       <TableRow>
        <TableCell colSpan={3}>Total</TableCell>
        <TableCell className="text-right">
         {formatPrice(
          topProducts.reduce((acc, product) => {
           return acc + product.totalSold;
          }, 0)
         )}
        </TableCell>
       </TableRow>
      </TableFooter>
     </Table>
    </CardContent>
   </Card>
  </div>
 );
};

export default Overview;
