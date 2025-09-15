import InputWithLabel from "@/components/global/InputWithLabel";
import Overview from "@/components/pages/dashboard/Overview";
import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import { endOfDayIsoLocal, startOfDayIsoLocal } from "@/lib/isoLocal";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { getUser } from "@/lib/supabase/actions/server/user";
import { endOfToday, startOfToday } from "date-fns";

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
      from: startOfToday(),
      to: endOfToday(),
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
  <div className="flex flex-col gap-7">
   <div className="flex justify-between items-center">
    {/* <H2>{DateTitleMaker(parsedDateRange)}</H2> */}
    <InputWithLabel
     type="date"
     id="orderDateRange"
     numberOfMonth={2}
     updateParam={{ paramName: "dateRange" }}
     dateType="range"
     mainClass="w-full @md:w-fit"
     placeholder="Filter by date"
     channel="overview"
     date={{
      from: new Date(startOfDayIsoLocal()),
      to: new Date(endOfDayIsoLocal()),
     }}
    />
    {/* <InputWithLabel
     type="select"
     id="filter_by_date"
     options={dateRanges.map((date) => ({
      label: date.label,
      value: JSON.stringify(date.value),
     }))}
     defaultValue={JSON.stringify(parsedDateRange)}
     updateParam={{ paramName: "dateRange" }}
     mainClass="max-w-[140px]"
     channel="overview"
    /> */}
   </div>
   <LiveOrdersRefresher />
   <Overview
    orders={orders}
    customers={customers}
    dateRange={parsedDateRange}
   />
  </div>
 );
};

export default DashboardPage;
