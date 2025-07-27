"use server";

import H2 from "@/components/global/typography/H2";
import Overview from "@/components/pages/dashboard/Overview";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getOrders } from "@/lib/supabase/actions/server/orders";
import { format } from "date-fns";

const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search } = await searchParams;
 const orders = await getOrders({
  searchTerm: search,
 });
 const customers = await getCustomers();
 // const products = await getProducts({});
 return (
  <>
   <H2>{format(new Date(), "LLLL")} overview</H2>
   <Overview orders={orders} customers={customers} />
  </>
 );
};

export default Home;
