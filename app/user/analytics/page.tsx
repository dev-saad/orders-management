import Analytics from "@/components/pages/analytics/Analytics";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { getNow } from "@/lib/utils";
import { endOfDay, startOfDay } from "date-fns";
import { format } from "date-fns-tz";

const AnalyticsPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;
 const parsedDateRange =
  !!dateRange && dateRange
   ? JSON.parse(decodeURIComponent(dateRange))
   : {
      from: format(startOfDay(getNow()), "Asia/Dhaka"),
      to: format(endOfDay(getNow()), "Asia/Dhaka"),
     };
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
