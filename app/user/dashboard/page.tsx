import Overview from "@/components/pages/dashboard/Overview";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { Status } from "@/lib/enums/orderEnums";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import {
 fetchHourlyOrders,
 getOrders,
} from "@/lib/supabase/actions/server/orders";
import { getUser } from "@/lib/supabase/actions/server/user";

const DashboardPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  dateRange: string;
  status: Status;
 }>;
}) => {
 const { dateRange, status } = await searchParams;
 const user = await getUser();

 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const orderStats =
  parsedDateRange &&
  user?.id &&
  (await fetchHourlyOrders(parsedDateRange, user?.id));

 const customers = await getCustomers({
  dateRange: parsedDateRange,
  toBeFetchData: "id, name, phone, created_at",
  user: user?.id,
  noPaging: true,
 });

 const orders = await getOrders({
  dateRange: parsedDateRange,
  toBeFetchData:
   "id, invoice, status, customer:customers!inner(id, name, phone), total, created_at",
  user: user?.id,
  status: status,
  noPaging: true,
 });
 return (
  <>
   <LiveOrdersRefresher />
   <Overview
    customers={customers}
    dateRange={parsedDateRange}
    orderStats={orderStats}
    orders={orders.rows}
   />
  </>
 );
};

export default DashboardPage;
