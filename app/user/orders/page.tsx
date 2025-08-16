"use server";
import OrdersContent from "@/components/pages/orders/OrdersContent";
import { Status } from "@/lib/enums/orderEnums";
import { getOrders } from "@/lib/supabase/actions/server/orders";

const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  status: Status;
 }>;
}) => {
 const { search, dateRange, status } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const orders = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
  status: status === "DEFAULT" ? "" : status,
 });
 return <OrdersContent data={orders} />;
};

export default Home;
