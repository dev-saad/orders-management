"use server";
import OrdersContent from "@/components/orders/OrdersContent";
import { getOrders } from "@/lib/supabase/actions/orders";

const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  status: string;
 }>;
}) => {
 const { search, dateRange, status } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(dateRange);
 const orders = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
  status: status === "DEFAULT" ? "" : status,
 });
 return (
  <div className="flex flex-col gap-7">
   <OrdersContent data={orders} />
  </div>
 );
};

export default Home;
