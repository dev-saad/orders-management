// data.ts
import type { ChartConfig } from "@/components/ui/chart";
import { getTopCustomers } from "@/lib/actions/customer";
import { getTopProducts } from "@/lib/actions/product";
import type { CustomersType } from "@/lib/types/customerTypes";
import { getOrdersByUsers } from "./actions/order";
import { Database } from "./types/database";
import { OrdersType } from "./types/orderTypes";

// This replaces your old buildChartData
export function buildChartData(
 orderStats: Database["public"]["Functions"]["get_order_stats_hourly"]["Returns"], // <-- from fetchHourlyOrders
 customers: CustomersType,
 orders?: OrdersType
) {
 // Convert RPC rows into chart-ready format
 const orderChartData = orderStats.map((row) => ({
  date: row.bucket_timestamp,
  totalOrders: {
   count: row.total_orders_count,
   totalAmount: row.total_orders_amount,
  },
  deliveredOrders: {
   count: row.delivered_orders_count,
   totalAmount: row.delivered_orders_amount,
  },
  processingOrders: {
   count: row.processing_orders_count,
   totalAmount: row.processing_orders_amount,
  },
  canceledOrders: {
   count: row.canceled_orders_count,
   totalAmount: row.canceled_orders_amount,
  },
  returnedOrders: {
   count: row.returned_orders_count,
   totalAmount: row.returned_orders_amount,
  },
  totalProfit: row.total_profit,
  totalSales: row.total_sales,
  customerCount: customers.filter(
   (c) =>
    new Date(c.created_at).toISOString().slice(0, 13) ===
    row.bucket_timestamp.slice(0, 13)
  ).length, // match hourly bucket
 }));

 // Top lists (still need raw orders if you want exact products, otherwise skip)
 const topProducts = getTopProducts([]); // <-- replace [] with full orders if needed
 const topCustomers = getTopCustomers([]); // same here
 const ordersByUsers = getOrdersByUsers([]); // same here

 // Totals
 const totalSales = orderChartData.reduce((acc, r) => acc + r.totalSales, 0);
 const totalProfit = orderChartData.reduce((acc, r) => acc + r.totalProfit, 0);

 // Helper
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

 const totalSumFunc = <K extends BucketKey>(key: K) => {
  const count = orderChartData.reduce(
   (acc, row) => acc + (row[key]?.count ?? 0),
   0
  );
  const totalAmount = orderChartData.reduce(
   (acc, row) => acc + (row[key]?.totalAmount ?? 0),
   0
  );
  return { count, totalAmount };
 };

 // Chart config
 const chartConfig = {
  ["totalOrders.count"]: { label: "Orders", color: "var(--chart-1)" },
  ["totalOrders.totalAmount"]: { label: "Amount", color: "var(--chart-2)" },

  ["processingOrders.count"]: { label: "Processing", color: "var(--chart-1)" },
  ["processingOrders.totalAmount"]: {
   label: "Amount",
   color: "var(--chart-2)",
  },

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

 // Cards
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
   const t = totalSumFunc("processingOrders");
   return {
    id: "processing-orders",
    title: "Processing Orders",
    stat: t.count,
    sub: { label: "Amount", value: t.totalAmount },
    chartData: orderChartData,
    dataKeys: [
     { key: "processingOrders.count" },
     { key: "processingOrders.totalAmount" },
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
   chartData: orderChartData,
   dataKeys: [{ key: "customerCount" }] as const,
  },
 ] as const;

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
  {
   id: "orders",
   title: "Orders",
   rows: orders,
   type: "orders" as const,
  },
  {
   id: "users-orders",
   title: "User Orders",
   rows: ordersByUsers,
   type: "ordersByUsers" as const,
  },
 ] as const;

 return {
  chartConfig,
  overviewCards,
  overviewTables,
  orderChartData,
  customerChartData: [], // could be filled with an RPC too
  customers,
  totals: { totalSales, totalProfit },
 };
}

// Handy exported types if you want them in the component
export type OverviewCards = ReturnType<typeof buildChartData>["overviewCards"];
export type OverviewCard = OverviewCards[number];
export type OverviewTables = ReturnType<
 typeof buildChartData
>["overviewTables"];
export type OverviewTable = OverviewTables[number];
