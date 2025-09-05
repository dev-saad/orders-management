"use server";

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
  pageSize: pageSize || 40,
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
