import Overview from "@/components/pages/dashboard/Overview";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { getUser } from "@/lib/supabase/actions/server/user";
import { endOfDay, startOfDay } from "date-fns";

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
 const parsedDateRange =
  !!dateRange && dateRange
   ? JSON.parse(decodeURIComponent(dateRange))
   : {
      from: startOfDay(new Date()),
      to: endOfDay(new Date()),
     };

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
