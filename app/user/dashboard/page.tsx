import Overview from "@/components/pages/dashboard/Overview";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { getUser } from "@/lib/supabase/actions/server/user";
import { resolveUserTz, todayUtcRangeForTz } from "@/lib/tz-range";
import { cookies } from "next/headers";

const DashboardPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;
 const user = await getUser();
 const tz = resolveUserTz({
  cookieTz: (await cookies()).get("tz")?.value,
  fallback: "UTC",
 });

 // 2) If URL already has a range, use it; else compute the perfect UTC range for *user's* today
 const defaultRange = todayUtcRangeForTz(tz); // -> { from:"...Z", to:"...Z" }

 const parsedDateRange = dateRange
  ? JSON.parse(decodeURIComponent(dateRange))
  : defaultRange;

 const orders = await fetchAllOrders({
  dateRange: parsedDateRange,
  data:
   "id, invoice, status, total, profit, created_at, customer:customers!inner(id, name, phone, created_at), order_items (id, quantity, product:product_id (id, product_code, name, selling_price, in_stock, created_at),total,profit)",
  user: user?.id,
 });
 const customers = await fetchAllCustomers({
  dateRange: parsedDateRange,
  data: "id, name, phone, created_at",
  user: user?.id,
 });

 //  if (!dateRange) {
 //   redirect(
 //    `/user/dashboard?dateRange=${JSON.stringify({
 //     from: startOfToday(),
 //     to: endOfToday(),
 //    })}`
 //   );
 //  }
 // const products = await getProducts({});
 return (
  <>
   <LiveOrdersRefresher />
   <Overview
    orders={orders}
    customers={customers}
    dateRange={parsedDateRange}
   />
  </>
 );
};

export default DashboardPage;
