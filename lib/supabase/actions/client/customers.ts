import { apiGet } from "@/lib/api/base";
import { CustomerRow, CustomersApiStructured } from "@/lib/types/customerTypes";
import { DateRange } from "react-day-picker";

export async function fetchCustomers(opts: {
 searchTerm?: string;
 dateRange?: DateRange;
 page?: number;
 pageSize?: number;
}) {
 return apiGet<CustomersApiStructured>("/api/customers", {
  params: {
   ...opts,
   dateFrom: opts.dateRange?.from,
   dateTo: opts.dateRange?.to,
  },
 });
}

export async function fetchCustomerById(id: string) {
 return apiGet<CustomerRow>(`/api/customers/${id}`);
}
