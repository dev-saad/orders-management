import { apiGet } from "@/lib/api/base";
import { Status } from "@/lib/enums/orderEnums";
import type { OrderRow, OrdersApiStructured } from "@/lib/types/orderTypes";
import { DateRange } from "react-day-picker";

export async function fetchOrders(opts: {
 searchTerm?: string;
 dateRange?: DateRange;
 status?: Status;
 page?: number;
 pageSize?: number;
}) {
 return apiGet<OrdersApiStructured>("/api/orders", {
  params: {
   ...opts,
   dateFrom: opts.dateRange?.from,
   dateTo: opts.dateRange?.to,
  },
 });
}

export async function fetchOrderById(id: string) {
 return apiGet<OrderRow>(`/api/orders/${id}`);
}
