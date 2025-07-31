"use client";

import CopyElement from "@/components/global/CopyElement";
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
import { getTopCustomers } from "@/lib/actions/customer";
import { handleGroupData } from "@/lib/actions/global";
import { getTopProducts } from "@/lib/actions/product";
import { Status } from "@/lib/enums/orderEnums";
import { formatOrderChartData } from "@/lib/formatChartData";
import { CustomerType } from "@/lib/types/customerTypes";
import { OrderType } from "@/lib/types/orderTypes";
import { formatPrice } from "@/lib/utils";
import { format } from "date-fns";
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
 const { groupedData: groupedOrders, filteredData: filteredOrders } =
  handleGroupData(orders.filter((order) => order.status === Status.Delivered));
 const { groupedData: groupedCustomers, filteredData: filteredCustomers } =
  handleGroupData(customers);

 const topProducts = getTopProducts(filteredOrders);
 const topCustomers = getTopCustomers(filteredOrders);

 // Formatting data for the chart
 const orderChartData = formatOrderChartData(groupedOrders);
 const customerChartData = Object.entries(groupedCustomers)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([date, customers]) => ({
   date,
   customerCount: customers.length,
  }));

 const totalSales = orderChartData.reduce((acc, order) => {
  return acc + order.totalSales;
 }, 0);
 const totalProfit = orderChartData.reduce((acc, order) => {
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
      <H3>{filteredOrders.length}</H3>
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
      chartData={orderChartData}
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
      chartData={orderChartData}
      dataKeys={[{ key: "totalProfit" }]}
      dateFormatter={(value) => format(value, "dd")}
     />
    </CardContent>
   </Card>
   <Card>
    <CardHeader>
     <CardDescription>New Customers</CardDescription>
     <CardTitle>
      <H3>{filteredCustomers.length}</H3>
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
        <TableHead className="text-right">Amount</TableHead>
       </TableRow>
      </TableHeader>
      <TableBody>
       {topProducts.map((product) => (
        <TableRow key={product.productId} className="group">
         <TableCell className="font-medium">
          <CopyElement copy={product.productId}>
           #{product.productId.slice(0, 3)}...{product.productId.slice(-3)}
          </CopyElement>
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
   <Card className="sm:col-span-2">
    <CardHeader>
     <CardDescription>Top 5 customers</CardDescription>
    </CardHeader>
    <CardContent>
     <Table>
      <TableCaption>Top customers in {format(new Date(), "LLLL")}</TableCaption>
      <TableHeader>
       <TableRow>
        <TableHead className="w-[100px]">Id</TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Phone</TableHead>
        <TableHead>Orders</TableHead>
        <TableHead className="text-right">Amount</TableHead>
       </TableRow>
      </TableHeader>
      <TableBody>
       {topCustomers.map((customer) => (
        <TableRow key={customer.id} className="group">
         <TableCell className="font-medium">
          <CopyElement copy={customer.id}>
           #{customer.id.slice(0, 3)}...{customer.id.slice(-3)}
          </CopyElement>
         </TableCell>
         <TableCell>{customer.name}</TableCell>
         <TableCell>{customer.phone}</TableCell>
         <TableCell>{customer.totalOrders}</TableCell>
         <TableCell className="text-right">
          {formatPrice(customer.totalSpent)}
         </TableCell>
        </TableRow>
       ))}
      </TableBody>
      <TableFooter>
       <TableRow>
        <TableCell colSpan={4}>Total</TableCell>
        <TableCell className="text-right">
         {formatPrice(
          topCustomers.reduce((acc, customer) => {
           return acc + customer.totalSpent;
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
