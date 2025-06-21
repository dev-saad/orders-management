"use server";
import OrderInputs from "@/components/orders/OrderInputs";
import OrdersContent from "@/components/orders/OrdersContent";
import { Separator } from "@/components/ui/separator";
import { getCustomers } from "@/lib/supabase/actions/customers";
import { getOrders } from "@/lib/supabase/actions/orders";
import { getProducts } from "@/lib/supabase/actions/products";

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
 const products = await getProducts({});
 return (
  <div className="container flex flex-col gap-7">
   <OrderInputs customers={customers} products={products} />
   <Separator />
   <OrdersContent data={orders} />
  </div>
 );
};

export default Home;
