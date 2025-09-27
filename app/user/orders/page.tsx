import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import OrdersContent from "@/components/pages/orders/OrdersContent";
import { Status } from "@/lib/enums/orderEnums";
import { getOrders } from "@/lib/supabase/actions/server/orders";
import { Suspense } from "react";
import OrderLoading from "./loading";

const OrdersPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  status: Status;
  page: number;
  pageSize: number;
 }>;
}) => {
 const { search, dateRange, status, page, pageSize } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const orders = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
  status: status,
  page: page || 1,
  pageSize: pageSize || 12,
  toBeFetchData:
   "id,invoice,delivery_address,delivery_city,delivery_area,status,total,created_at,paid,due,steadfast_id,printed,customer:customers!inner(name, phone, alternative_phone), user:profiles!orders_user_id_fkey(first_name, last_name)",
 });

 return (
  <Suspense fallback={<OrderLoading />}>
   <LiveOrdersRefresher />

   <OrdersContent
    data={orders.rows}
    totalPages={orders.totalPages}
    totalItems={orders.total}
   />
  </Suspense>
 );
};

export default OrdersPage;
