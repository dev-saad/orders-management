// Overview.tsx
"use client";

import CopyElement from "@/components/global/CopyElement";
import InputWithLabel from "@/components/global/InputWithLabel";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import { Badge } from "@/components/ui/badge";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
} from "@/components/ui/card";
import {
 Table,
 TableBody,
 TableCell,
 TableFooter,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import useScroll from "@/hooks/useScroll";
import { buildChartData } from "@/lib/chartData";
import type { CustomersType } from "@/lib/types/customerTypes";
import { Database } from "@/lib/types/database";
import { cn, formatPrice } from "@/lib/utils";
import { endOfToday, startOfToday } from "date-fns";
import { useState } from "react";
import { DateRange } from "react-day-picker";
import ChartCard from "../dashboard/ChartCard";

const Analytics = ({
 customers,
 dateRange,
 orderStats,
}: {
 customers: CustomersType;
 dateRange: DateRange;
 orderStats: Database["public"]["Functions"]["get_order_stats_hourly"]["Returns"];
}) => {
 const [activeOrderStatus, setActiveOrderStatus] = useState("total-orders");
 const { chartConfig, overviewCards, overviewTables } = buildChartData(
  orderStats,
  customers
 );
 const { y } = useScroll();

 console.log("order", overviewCards);

 const topProducts = overviewTables.find((t) => t.id === "top-products")!.rows;
 const topCustomers = overviewTables.find(
  (t) => t.id === "top-customers"
 )!.rows;
 const activeCardData = overviewCards.find(
  (card) => card.id === activeOrderStatus
 );
 const customerCardData = overviewCards.find(
  (card) => card.id === "new-customers"
 );
 const profitCardData = overviewCards.find(
  (card) => card.id === "total-profit"
 );

 const ordersByUsers = overviewTables.find(
  (t) => t.id === "users-orders"
 )!.rows;

 console.log(ordersByUsers);

 return (
  <div className="flex flex-col gap-7">
   <InputWithLabel
    type="date"
    id="orderDateRange"
    numberOfMonth={2}
    updateParam={{
     paramName: "dateRange",
     defaultValue: {
      from: startOfToday(),
      to: endOfToday(),
     },
    }}
    dateType="range"
    mainClass={cn(
     "w-full ease-in-out duration-300",
     y > 90 &&
      "sticky top-0 z-20 translate-y-13 scale-103 ease-out duration-300 shadow-lg"
    )}
    className="bg-primary-foreground dark:bg-primary-foreground"
    placeholder="Filter by date"
    channel="analytics"
   />
   <div className="flex flex-col gap-5 box-shadow">
    <Tabs defaultValue="orders">
     <TabsList>
      <TabsTrigger value="orders">Orders</TabsTrigger>
      <TabsTrigger value="profits">Profits</TabsTrigger>
      <TabsTrigger value="customers">Customers</TabsTrigger>
     </TabsList>
     <TabsContent value="orders" className="relative">
      <InputWithLabel
       id="select-status"
       type="select"
       options={[
        {
         label: "All",
         value: "total-orders",
        },
        {
         label: "Processing",
         value: "processing-orders",
        },
        {
         label: "Delivered",
         value: "delivered-orders",
        },
        {
         label: "Canceled",
         value: "canceled-orders",
        },
        {
         label: "Returned",
         value: "returned-orders",
        },
       ]}
       onSelectChange={setActiveOrderStatus}
       value={activeOrderStatus}
       mainClass="max-w-[120px] ml-auto mb-5 absolute right-6 top-6"
      />
      {activeCardData && (
       <ChartCard
        data={activeCardData}
        chartConfig={chartConfig}
        dateRange={dateRange}
        name="analytics"
       />
      )}
     </TabsContent>
     <TabsContent value="profits">
      {profitCardData && (
       <ChartCard
        data={profitCardData}
        chartConfig={chartConfig}
        dateRange={dateRange}
        name="overview"
       />
      )}
     </TabsContent>
     <TabsContent value="customers">
      {customerCardData && (
       <ChartCard
        data={customerCardData}
        chartConfig={chartConfig}
        dateRange={dateRange}
        name="analytics"
       />
      )}
     </TabsContent>
    </Tabs>

    <Tabs defaultValue="products">
     <TabsList>
      <TabsTrigger value="customers">Customers</TabsTrigger>
      <TabsTrigger value="products">Products</TabsTrigger>
      <TabsTrigger value="employees">Employees</TabsTrigger>
     </TabsList>
     <TabsContent value="customers">
      <Card className="">
       <CardHeader>
        <CardDescription>Customer served</CardDescription>
       </CardHeader>
       <LoadingOverlay name="analytics">
        <CardContent className="max-h-[80vh] relative overflow-auto">
         <Table>
          <TableHeader className="sticky top-0 bg-secondary">
           <TableRow>
            <TableHead className="w-[100px]">Id</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Orders</TableHead>
            <TableHead className="text-right">Amount</TableHead>
           </TableRow>
          </TableHeader>
          <TableBody className="">
           {topCustomers.map((c) => (
            <TableRow key={c.id} className="group">
             <TableCell className="font-medium">
              <CopyElement copy={c.id}>
               #{c.id.slice(0, 3)}...{c.id.slice(-3)}
              </CopyElement>
             </TableCell>
             <TableCell>{c.name}</TableCell>
             <TableCell>{c.phone}</TableCell>
             <TableCell>{c.totalOrders}</TableCell>
             <TableCell className="text-right">
              {formatPrice(c.totalSpent)}
             </TableCell>
            </TableRow>
           ))}
          </TableBody>
          <TableFooter className="sticky bottom-0 bg-secondary">
           <TableRow>
            <TableCell colSpan={3}>Total</TableCell>
            <TableCell>
             {topCustomers.reduce((acc, p) => acc + p.totalOrders, 0)}
            </TableCell>
            <TableCell className="text-right">
             {formatPrice(
              topCustomers.reduce((acc, p) => acc + p.totalSpent, 0)
             )}
            </TableCell>
           </TableRow>
          </TableFooter>
         </Table>
        </CardContent>
       </LoadingOverlay>
      </Card>
     </TabsContent>
     <TabsContent value="products">
      <Card className="">
       <CardHeader>
        <CardDescription>Products sold</CardDescription>
       </CardHeader>
       <LoadingOverlay name="analytics">
        <CardContent className="max-h-[80vh] relative overflow-auto">
         <Table>
          <TableHeader className="sticky top-0 bg-secondary">
           <TableRow>
            <TableHead className="w-[100px]">Id</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead className="text-right">Amount</TableHead>
           </TableRow>
          </TableHeader>
          <TableBody>
           {topProducts.map((p) => (
            <TableRow key={p.productId} className="group">
             <TableCell className="font-medium">
              <CopyElement copy={p.productCode}>#{p.productCode}</CopyElement>
             </TableCell>
             <TableCell>{p.name}</TableCell>
             <TableCell>{p.totalQuantity}</TableCell>
             <TableCell className="text-right">
              {formatPrice(p.totalSold)}
             </TableCell>
            </TableRow>
           ))}
          </TableBody>
          <TableFooter className="sticky bottom-0 bg-secondary">
           <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell>
             {topProducts.reduce((acc, p) => acc + p.totalQuantity, 0)}
            </TableCell>
            <TableCell className="text-right">
             {formatPrice(topProducts.reduce((acc, p) => acc + p.totalSold, 0))}
            </TableCell>
           </TableRow>
          </TableFooter>
         </Table>
        </CardContent>
       </LoadingOverlay>
      </Card>
     </TabsContent>
     <TabsContent value="employees">
      <Card className="lg:col-span-3 2xl:col-span-6">
       <CardHeader>
        <CardDescription>Orders Taken By Employees</CardDescription>
       </CardHeader>
       <LoadingOverlay name="analytics">
        <CardContent className="max-h-[80vh] relative overflow-auto">
         <Table>
          {/* <TableCaption>
       Top sold product in {format(new Date(), "LLLL")}
      </TableCaption> */}
          <TableHeader className="sticky top-0 bg-secondary">
           <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Total Orders</TableHead>
            <TableHead>Processing Orders</TableHead>
            <TableHead>Delivered Orders</TableHead>
            <TableHead>Canceled Orders</TableHead>
            <TableHead>Returned Orders</TableHead>
            <TableHead>Highest Order Price</TableHead>
            <TableHead>Lowest Order Price</TableHead>
           </TableRow>
          </TableHeader>
          <TableBody>
           {ordersByUsers.map((p) => (
            <TableRow key={p.id} className="group">
             <TableCell className="font-medium">
              <CopyElement copy={p.email}>
               <Badge variant="secondary">{p.email}</Badge>
              </CopyElement>
             </TableCell>
             <TableCell>{p.name}</TableCell>
             <TableCell>
              <Badge variant="outline">{p.totalOrders.total}</Badge> - (
              {formatPrice(p.totalOrders.amount)})
             </TableCell>
             <TableCell>
              <Badge variant="outline">{p.processingOrders.total}</Badge> - (
              {formatPrice(p.processingOrders.amount)})
             </TableCell>
             <TableCell>
              <Badge variant="outline">{p.deliveredOrders.total}</Badge> - (
              {formatPrice(p.deliveredOrders.amount)})
             </TableCell>
             <TableCell>
              <Badge variant="outline">{p.canceledOrders.total}</Badge> - (
              {formatPrice(p.canceledOrders.amount)})
             </TableCell>
             <TableCell>
              <Badge variant="outline">{p.returnedOrders.total}</Badge> - (
              {formatPrice(p.returnedOrders.amount)})
             </TableCell>
             <TableCell>{formatPrice(p.highestOrderPrice.price)}</TableCell>
             <TableCell>{formatPrice(p.lowestOrderPrice.price)}</TableCell>
            </TableRow>
           ))}
          </TableBody>
         </Table>
        </CardContent>
       </LoadingOverlay>
      </Card>
     </TabsContent>
    </Tabs>
   </div>
  </div>
 );
};

export default Analytics;
