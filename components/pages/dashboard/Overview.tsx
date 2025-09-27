// Overview.tsx
"use client";

import { DataTable } from "@/components/global/DataTable";
import InputWithLabel from "@/components/global/InputWithLabel";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import { Card, CardContent } from "@/components/ui/card";
import { useBuildHref } from "@/hooks/useBuildHref";
import useScroll from "@/hooks/useScroll";
import { buildChartData } from "@/lib/chartData";
import { orderSheetParam } from "@/lib/config";
import { orderColumns } from "@/lib/tables/orderTableCols";
import type { CustomersType } from "@/lib/types/customerTypes";
import { Database } from "@/lib/types/database";
import { OrderRow, OrdersType } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";
import { endOfToday, startOfToday } from "date-fns";
import { EditIcon, EyeIcon } from "lucide-react";
import { useState } from "react";
import { DateRange } from "react-day-picker";
import ChartCard from "./ChartCard";

const Overview = ({
 customers,
 dateRange,
 orderStats,
 orders,
}: {
 customers: CustomersType;
 dateRange: DateRange;
 orderStats: Database["public"]["Functions"]["get_order_stats_hourly"]["Returns"];
 orders: OrdersType;
}) => {
 const [activeOrderStatus, setActiveOrderStatus] = useState("total-orders");
 const { chartConfig, overviewCards, overviewTables } = buildChartData(
  orderStats,
  customers,
  orders
 );
 const [selectedRows, setSelectedRows] = useState<string[]>([]);
 const buildHref = useBuildHref();

 const { y } = useScroll();

 const activeCardData = overviewCards.find(
  (card) => card.id === activeOrderStatus
 );

 const orderTableData = overviewTables.find((table) => table.id === "orders");

 console.log(orderTableData);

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
    <div className="relative">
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
    </div>
    <Card>
     <CardContent>
      <LoadingOverlay name="overview">
       <DataTable<OrderRow, unknown>
        data={orders}
        columns={orderColumns}
        title="Your orders"
        setSelectedRows={setSelectedRows}
        hiddenColumns={[
         "id",
         "delivery_city_area",
         "steadfast_id",
         "printed",
         "paid_badge",
         "delivery_address",
         "paid",
         "due",
         "created_by",
        ]}
        contextMenuItems={[
         {
          header: "Actions",
          name: "View",
          id: "view-order",
          Icon: EyeIcon,
          href: {
           link: (row) =>
            buildHref(orderSheetParam, "true") + `&id=${row.getValue("id")}`,
           shallow: true,
           prefetch: true,
           scroll: false,
          },
          hidden: selectedRows.length > 1,
         },
         {
          name: "Edit",
          id: "edit-order",
          Icon: EditIcon,
          href: {
           link: (row) =>
            buildHref(orderSheetParam, "true") +
            `&id=${row.getValue("id")}&edit=true`,
           shallow: true,
           prefetch: true,
           replace: true,
           scroll: false,
          },
          hidden: selectedRows.length > 1,
         },
        ]}
       />
      </LoadingOverlay>
     </CardContent>
    </Card>

    {/* <CustomPagination totalPages={totalPages} totalItems={totalItems} /> */}
   </div>
  </div>
 );
};

export default Overview;
