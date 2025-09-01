"use server";

import LiveOrdersRefresher from "@/components/pages/orders/LiveOrderRefresher";
import OrdersContent from "@/components/pages/orders/OrdersContent";
import { Status } from "@/lib/enums/orderEnums";
import { getOrders } from "@/lib/supabase/actions/server/orders";
import { Suspense } from "react";

const OrdersPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  status: Status;
  page: number;
 }>;
}) => {
 const { search, dateRange, status, page } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const orders = await getOrders({
  searchTerm: search,
  dateRange: parsedDateRange,
  // @ts-expect-error It's just a validating so that filter works
  status: status === "ALL" ? "" : status,
  page: page || 1,
  pageSize: 40,
 });

 return (
  <Suspense>
   <LiveOrdersRefresher />
   <OrdersContent data={orders.rows} totalPages={orders.totalPages} />
  </Suspense>
 );
};

export default OrdersPage;
