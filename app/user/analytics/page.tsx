import Analytics from "@/components/pages/analytics/Analytics";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { fetchHourlyOrders } from "@/lib/supabase/actions/server/orders";

const AnalyticsPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;

 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const orderStats =
  parsedDateRange && (await fetchHourlyOrders(parsedDateRange));

 const customers = await getCustomers({
  dateRange: parsedDateRange,
  toBeFetchData: "id, name, phone, created_at",
  noPaging: true,
 });
 return (
  <>
   <LiveOrdersRefresher />
   <Analytics
    customers={customers}
    dateRange={parsedDateRange}
    orderStats={orderStats}
   />
  </>
 );
};

export default AnalyticsPage;
