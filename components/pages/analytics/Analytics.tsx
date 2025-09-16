// Overview.tsx
"use client";

import Chart from "@/components/global/Chart";
import CopyElement from "@/components/global/CopyElement";
import InputWithLabel from "@/components/global/InputWithLabel";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import NumberFlowPrice from "@/components/global/NumberFlowPrice";
import H3 from "@/components/global/typography/H3";
import { Badge } from "@/components/ui/badge";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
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
import { buildChartData } from "@/lib/chartData";
import type { CustomersType } from "@/lib/types/customerTypes";
import type { OrdersType } from "@/lib/types/orderTypes";
import { formatPrice, makeSmartDateFormatter } from "@/lib/utils";
import NumberFlow from "@number-flow/react";
import { endOfToday, startOfToday } from "date-fns";
import { DateRange } from "react-day-picker";

const Analytics = ({
 orders,
 customers,
 dateRange,
}: {
 orders: OrdersType;
 customers: CustomersType;
 dateRange: DateRange;
}) => {
 const { chartConfig, overviewCards, overviewTables } = buildChartData(
  orders,
  customers,
  dateRange
 );

 const topProducts = overviewTables.find((t) => t.id === "top-products")!.rows;
 const topCustomers = overviewTables.find(
  (t) => t.id === "top-customers"
 )!.rows;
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
    mainClass="w-full @md:w-fit"
    placeholder="Filter by date"
    channel="analytics"
   />
   <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-6 gap-4">
    {overviewCards.map((card) => (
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
      <LoadingOverlay name="analytics" className="mt-auto">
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
    ))}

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

    <Card className="lg:col-span-2 2xl:col-span-3">
     <CardHeader>
      <CardDescription>Products sold</CardDescription>
     </CardHeader>
     <LoadingOverlay name="analytics">
      <CardContent className="max-h-[80vh] relative overflow-auto">
       <Table>
        {/* <TableCaption>
       Top sold product in {format(new Date(), "LLLL")}
      </TableCaption> */}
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
            <CopyElement copy={p.productId}>#{p.productCode}</CopyElement>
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

    <Card className="lg:col-span-2 2xl:col-span-3">
     <CardHeader>
      <CardDescription>Customer served</CardDescription>
     </CardHeader>
     <LoadingOverlay name="analytics">
      <CardContent className="max-h-[80vh] relative overflow-auto">
       <Table>
        {/* <TableCaption>Top customers in {format(new Date(), "LLLL")}</TableCaption> */}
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
           {formatPrice(topCustomers.reduce((acc, p) => acc + p.totalSpent, 0))}
          </TableCell>
         </TableRow>
        </TableFooter>
       </Table>
      </CardContent>
     </LoadingOverlay>
    </Card>
   </div>
  </div>
 );
};

export default Analytics;
