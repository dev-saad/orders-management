import OrderInputs from "@/components/OrderInputs";
import OrdersContent from "@/components/OrdersContent";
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
 console.log(dateRange);
 const parsedDateRange = dateRange && JSON.parse(dateRange);
 console.log(parsedDateRange);
 const data = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
 });
 return (
  <div className="container py-10 sm:py-30 flex flex-col gap-7">
   <OrderInputs />
   <Separator />
   <OrdersContent data={data} />
  </div>
 );
};

export default Home;
