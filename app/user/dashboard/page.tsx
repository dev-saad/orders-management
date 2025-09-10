import InputWithLabel from "@/components/global/InputWithLabel";
import Overview from "@/components/pages/dashboard/Overview";
import { dateRanges } from "@/lib/options";
import { fetchCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllOrders } from "@/lib/supabase/actions/client/orders";
import { endOfToday, startOfToday } from "date-fns";
import { redirect } from "next/navigation";

const DashboardPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;
 const parsedDateRange = dateRange
  ? JSON.parse(dateRange)
  : {
     from: startOfToday(),
     to: endOfToday(),
    };
 const orders = await fetchAllOrders({
  dateRange: parsedDateRange,
 });
 const customers = await fetchCustomers({ dateRange: parsedDateRange });

 if (!dateRange) {
  redirect(
   `/user/dashboard?dateRange=${JSON.stringify({
    from: startOfToday(),
    to: endOfToday(),
   })}`
  );
 }
 // const products = await getProducts({});
 return (
  <div className="flex flex-col gap-7">
   <div className="flex justify-between items-center">
    {/* <H2>{DateTitleMaker(parsedDateRange)}</H2> */}
    <InputWithLabel
     type="select"
     id="filter_by_date"
     options={dateRanges.map((date) => ({
      label: date.label,
      value: JSON.stringify(date.value),
     }))}
     defaultValue={JSON.stringify(parsedDateRange)}
     updateParam={{ paramName: "dateRange" }}
     mainClass="max-w-[140px]"
    />
   </div>
   <Overview
    orders={orders}
    customers={customers.rows}
    dateRange={parsedDateRange}
   />
  </div>
 );
};

export default DashboardPage;
