"use server";

import Cards from "@/components/dashboard/Cards";
import H2 from "@/components/typography/H2";
import { getCustomers } from "@/lib/supabase/actions/customers";
import { getOrders } from "@/lib/supabase/actions/orders";
import { format } from "date-fns";

const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search, dateRange } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(dateRange);
 const orders = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
 });
 const customers = await getCustomers();
 // const products = await getProducts({});
 return (
  <div className="flex flex-col gap-7">
   <H2>{format(new Date(), "LLLL")} overview</H2>
   <Cards orders={orders} customers={customers} />
  </div>
 );
};

export default Home;
