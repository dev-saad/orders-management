// Overview.tsx
"use client";

import CopyElement from "@/components/global/CopyElement";
import InputWithLabel from "@/components/global/InputWithLabel";
import LoadingOverlay from "@/components/global/LoadingOverlay";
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
import type { OrdersType } from "@/lib/types/orderTypes";
import { cn, formatPrice } from "@/lib/utils";
import { endOfToday, startOfToday } from "date-fns";
import { useState } from "react";
import { DateRange } from "react-day-picker";
import ChartCard from "./ChartCard";

const Overview = ({
 orders,
 customers,
 dateRange,
}: {
 orders: OrdersType;
 customers: CustomersType;
 dateRange: DateRange;
}) => {
 const [activeOrderStatus, setActiveOrderStatus] = useState("total-orders");
 const { chartConfig, overviewCards, overviewTables } = buildChartData(
  orders,
  customers,
  dateRange
 );
 const { y } = useScroll();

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

 console.log("start and end of today", {
  from: startOfToday(),
  to: endOfToday(),
 });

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
    channel="overview"
   />
   <div className="flex flex-col gap-5 box-shadow">
    <Tabs defaultValue="orders">
     <TabsList>
      <TabsTrigger value="orders">Orders</TabsTrigger>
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
     <TabsContent value="customers">
      {customerCardData && (
       <ChartCard
        data={customerCardData}
        chartConfig={chartConfig}
        dateRange={dateRange}
        name="overview"
       />
      )}
     </TabsContent>
    </Tabs>
    {/* {overviewCards.map((card) => (
     <Card key={card.id} className="2xl:col-span-2 pb-2">
      <CardHeader>
       <CardDescription>{card.title}</CardDescription>
       <CardTitle>
        <H3>
         {card.id === "total-profit" ? (
          <NumberFlowPrice value={card.stat} />
         ) : (
          <NumberFlow value={card.stat} />
         )}
        </H3>
       </CardTitle>
       {"sub" in card && card.sub ? (
        <CardDescription className="text-primary text-base">
         {card.sub.label}:{" "}
         <span className="font-bold">
          <NumberFlowPrice value={card.sub.value} />
         </span>
        </CardDescription>
       ) : null}
      </CardHeader>
      <LoadingOverlay name="overview" className="mt-auto">
       <CardContent className="px-2">
        <Chart
         chartConfig={chartConfig}
         chartData={card.chartData}
         dataKeys={[...card.dataKeys]}
         dateFormatter={makeSmartDateFormatter(dateRange)}
        />
       </CardContent>
      </LoadingOverlay>
     </Card>
    ))} */}

    <Tabs defaultValue="products">
     <TabsList>
      <TabsTrigger value="products">Products</TabsTrigger>
      <TabsTrigger value="customers">Customers</TabsTrigger>
     </TabsList>
     <TabsContent value="customers">
      <Card className="">
       <CardHeader>
        <CardDescription>Customer served</CardDescription>
       </CardHeader>
       <LoadingOverlay name="overview">
        <CardContent className="max-h-[70vh] relative overflow-auto">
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
       <LoadingOverlay name="overview">
        <CardContent className="max-h-[70vh] relative overflow-auto">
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
    </Tabs>
   </div>
  </div>
 );
};

export default Overview;
