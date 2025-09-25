import Overview from "@/components/pages/dashboard/Overview";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { fetchHourlyOrders } from "@/lib/supabase/actions/server/orders";
import { getUser } from "@/lib/supabase/actions/server/user";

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

 console.log(user?.id);

 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const orderStats =
  parsedDateRange &&
  user?.id &&
  (await fetchHourlyOrders(parsedDateRange, user?.id));

 console.log("data", orderStats);

 const customers = await getCustomers({
  dateRange: parsedDateRange,
  toBeFetchData: "id, name, phone, created_at",
  user: user?.id,
  noPaging: true,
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
    customers={customers}
    dateRange={parsedDateRange}
    orderStats={orderStats}
   />
  </>
 );
};

export default DashboardPage;
