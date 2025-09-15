import Analytics from "@/components/pages/analytics/Analytics";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { resolveUserTz, todayUtcRangeForTz } from "@/lib/tz-range";
import { cookies, headers } from "next/headers";

const AnalyticsPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;
 // 1) Resolve user's tz on the server (prefer cookie, then header)
 const headerTz = (await headers()).get("x-vercel-ip-timezone"); // Vercel/Edge provides this
 const cookieTz = (await cookies()).get("tz")?.value ?? null; // set this once from client if you want
 const tz = resolveUserTz({ headerTz, cookieTz, fallback: "Asia/Dhaka" });
 //  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
 const defaultRange = todayUtcRangeForTz(tz); // { from: "...Z", to: "...Z" }
 const parsedDateRange = !!dateRange
  ? JSON.parse(decodeURIComponent(dateRange)) // expecting {from:"...Z",to:"...Z"}
  : defaultRange;

 const orders = await fetchAllOrders({
  dateRange: parsedDateRange,
  data:
   "id, invoice, status, total, profit, created_at, customer:customers!inner(id, name, phone, created_at), order_items (id, quantity, product:product_id (id, product_code, name, selling_price, in_stock, created_at),total,profit)",
 });
 const customers = await fetchAllCustomers({
  dateRange: parsedDateRange,
  data: "id, name, phone, created_at",
 });
 return (
  <>
   <LiveOrdersRefresher />
   <Analytics
    orders={orders}
    customers={customers}
    dateRange={parsedDateRange}
   />
  </>
 );
};

export default AnalyticsPage;
