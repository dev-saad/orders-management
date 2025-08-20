"use server";

import InputWithLabel from "@/components/global/InputWithLabel";
import H2 from "@/components/global/typography/H2";
import Overview from "@/components/pages/dashboard/Overview";
import { dateRanges } from "@/lib/options";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getOrders } from "@/lib/supabase/actions/server/orders";
import { DateTitleMaker } from "@/lib/utils";
import { endOfToday, startOfToday } from "date-fns";
import { redirect } from "next/navigation";

const Home = async ({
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
 const orders = await getOrders({
  dateRange: parsedDateRange,
 });
 const customers = await getCustomers({ dateRange: parsedDateRange });
 if (!dateRange) {
  redirect(`?dateRange=${JSON.stringify(parsedDateRange)}`);
 }
 // const products = await getProducts({});
 return (
  <>
   <div className="flex justify-between items-center">
    <H2>{DateTitleMaker(parsedDateRange)}</H2>
    <InputWithLabel
     type="select"
     id="filter_by_date"
     options={dateRanges}
     defaultValue={JSON.stringify(parsedDateRange)}
     updateParam={{ paramName: "dateRange" }}
     mainClass="max-w-[140px]"
    />
   </div>
   <Overview
    orders={orders.rows}
    customers={customers.rows}
    dateRange={parsedDateRange}
   />
  </>
 );
};

export default Home;
