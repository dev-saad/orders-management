"use server";
import OrderInputs from "@/components/orders/OrderInputs";
import OrdersContent from "@/components/orders/OrdersContent";
import { Separator } from "@/components/ui/separator";
import { getOrders } from "@/lib/supabase/actions/orders";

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
 const data = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
 });
 return (
  <div className="container flex flex-col gap-7">
   <OrderInputs />
   <Separator />
   <OrdersContent data={data} />
  </div>
 );
};

export default Home;
