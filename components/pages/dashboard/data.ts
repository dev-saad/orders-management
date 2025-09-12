// data.ts
import type { ChartConfig } from "@/components/ui/chart";
import { getTopCustomers } from "@/lib/actions/customer";
import { getTopProducts } from "@/lib/actions/product";
import {
 formatCustomerChartData,
 formatOrderChartData,
} from "@/lib/formatChartData";
import type { CustomersType } from "@/lib/types/customerTypes";
import type { OrdersType } from "@/lib/types/orderTypes";
import { format } from "date-fns";
import { groupBy } from "lodash";
import { DateRange } from "react-day-picker";

function toDate(v?: Date | string) {
 if (!v) return undefined;
 return v instanceof Date ? v : new Date(v);
}

/** Compare local calendar day (robust against TZ and time parts) */
function isSameLocalDay(a?: Date | string, b?: Date | string) {
 const da = toDate(a);
 const db = toDate(b);
 if (!da || !db || Number.isNaN(+da) || Number.isNaN(+db)) return false;
 return format(da, "yyyy-MM-dd") === format(db, "yyyy-MM-dd");
}

export function buildOverviewData(
 orders: OrdersType,
 customers: CustomersType,
 dateRange: DateRange
) {
 // ✅ If single calendar day, group by hour:minute; else by day
 const singleDay = isSameLocalDay(dateRange.from, dateRange.to);
 const keyFmt = singleDay ? "yyyy-MM-dd HH:mm" : "yyyy-MM-dd"; // ✅ minutes = mm

 // Grouping and filtering
 const groupedOrders = groupBy(orders, (item) =>
  format(new Date(item.created_at), keyFmt)
 );

 const groupedCustomers = groupBy(customers, (item) =>
  format(new Date(item.created_at), keyFmt)
 );

 // Top lists
 const topProducts = getTopProducts(orders);
 const topCustomers = getTopCustomers(orders);

 // Chart data
 const orderChartData = formatOrderChartData(groupedOrders);
 const customerChartData = formatCustomerChartData(groupedCustomers);

 // Totals
 const totalSales = orderChartData.reduce((acc, r) => acc + r.totalSales, 0);
 const totalProfit = orderChartData.reduce((acc, r) => acc + r.totalProfit, 0);

 // Types inferred from the data
 type OrderChartData = typeof orderChartData;
 type OrderChartPoint = OrderChartData[number];
 type BucketKey = {
  [K in keyof OrderChartPoint]: OrderChartPoint[K] extends {
   count: number;
   totalAmount: number;
  }
   ? K
   : never;
 }[keyof OrderChartPoint];

 // Sum helper for any bucket (totalOrders, deliveredOrders, etc.)
 const totalSumFunc = <K extends BucketKey>(key: K) => {
  const count = orderChartData.reduce(
   (acc, row) => acc + (row[key]?.count ?? 0),
   0
  );
  const totalAmountRaw = orderChartData.reduce(
   (acc, row) => acc + (row[key]?.totalAmount ?? 0),
   0
  );
  return { count, totalAmount: totalAmountRaw };
 };

 // Chart config for every series you render
 const chartConfig = {
  ["totalOrders.count"]: { label: "Orders", color: "var(--chart-1)" },
  ["totalOrders.totalAmount"]: { label: "Amount", color: "var(--chart-2)" },

  ["deliveredOrders.count"]: { label: "Delivered", color: "var(--chart-1)" },
  ["deliveredOrders.totalAmount"]: { label: "Amount", color: "var(--chart-2)" },

  ["canceledOrders.count"]: { label: "Canceled", color: "var(--chart-1)" },
  ["canceledOrders.totalAmount"]: { label: "Amount", color: "var(--chart-2)" },

  ["returnedOrders.count"]: { label: "Returned", color: "var(--chart-1)" },
  ["returnedOrders.totalAmount"]: { label: "Amount", color: "var(--chart-2)" },

  totalProfit: { label: "Profit", color: "var(--chart-1)" },
  totalSales: { label: "Sales", color: "var(--chart-1)" },
  customerCount: { label: "Customer", color: "var(--chart-1)" },
 } satisfies ChartConfig;

 // Cards config (ready to map in the UI)
 const overviewCards = [
  (() => {
   const t = totalSumFunc("totalOrders");
   return {
    id: "total-orders",
    title: "Total Orders",
    stat: t.count,
    sub: { label: "Amount", value: t.totalAmount },
    chartData: orderChartData,
    dataKeys: [
     { key: "totalOrders.count" },
     { key: "totalOrders.totalAmount" },
    ] as const,
   };
  })(),
  (() => {
   const t = totalSumFunc("deliveredOrders");
   return {
    id: "delivered-orders",
    title: "Delivered Orders",
    stat: t.count,
    sub: { label: "Amount", value: t.totalAmount },
    chartData: orderChartData,
    dataKeys: [
     { key: "deliveredOrders.count" },
     { key: "deliveredOrders.totalAmount" },
    ] as const,
   };
  })(),
  {
   id: "total-profit",
   title: "Total Profit",
   stat: totalProfit,
   chartData: orderChartData,
   dataKeys: [{ key: "totalProfit" }] as const,
  },
  (() => {
   const t = totalSumFunc("canceledOrders");
   return {
    id: "canceled-orders",
    title: "Canceled Orders",
    stat: t.count,
    sub: { label: "Amount", value: t.totalAmount },
    chartData: orderChartData,
    dataKeys: [
     { key: "canceledOrders.count" },
     { key: "canceledOrders.totalAmount" },
    ] as const,
   };
  })(),
  (() => {
   const t = totalSumFunc("returnedOrders");
   return {
    id: "returned-orders",
    title: "Returned Orders",
    stat: t.count,
    sub: { label: "Amount", value: t.totalAmount },
    chartData: orderChartData,
    dataKeys: [
     { key: "returnedOrders.count" },
     { key: "returnedOrders.totalAmount" },
    ] as const,
   };
  })(),
  {
   id: "new-customers",
   title: "New Customers",
   stat: customers.length,
   chartData: customerChartData,
   dataKeys: [{ key: "customerCount" }] as const,
  },
 ] as const;

 // Tables config
 const overviewTables = [
  {
   id: "top-products",
   title: "Top 5 products",
   rows: topProducts,
   type: "products" as const,
  },
  {
   id: "top-customers",
   title: "Top 5 customers",
   rows: topCustomers,
   type: "customers" as const,
  },
 ] as const;

 return {
  chartConfig,
  overviewCards,
  overviewTables,
  orderChartData,
  customerChartData,
  customers,
  totals: { totalSales, totalProfit },
 };
}

// Handy exported types if you want them in the component
export type OverviewCards = ReturnType<
 typeof buildOverviewData
>["overviewCards"];
export type OverviewCard = OverviewCards[number];
export type OverviewTables = ReturnType<
 typeof buildOverviewData
>["overviewTables"];
export type OverviewTable = OverviewTables[number];
