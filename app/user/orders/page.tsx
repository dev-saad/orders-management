import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import OrdersContent from "@/components/pages/orders/OrdersContent";
import { Status } from "@/lib/enums/orderEnums";
import { fetchOrders } from "@/lib/supabase/actions/client/orders";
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

 const orders = await fetchOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
  status: status,
  page: page || 1,
  pageSize: pageSize || 40,
  data:
   "id,invoice,delivery_address,delivery_city,delivery_area,status,total,subtotal,created_at,delivery_charge,discount,updated_at,paid,due,steadfast_id,printed,note,customer:customers!inner(id, name, phone, alternative_phone), order_items (id,quantity,product:product_id (id, name, selling_price, in_stock),variants,selling_price), user:profiles!orders_user_id_fkey(id, email, first_name, last_name)",
 });

 console.log(orders);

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
