import CustomersContent from "@/components/pages/customers/CustomersContent";
import { fetchCustomers } from "@/lib/supabase/actions/client/customers";
import { Suspense } from "react";
import CustomerLoading from "./loading";

const CustomersPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  pageSize: number;
  page: number;
 }>;
}) => {
 const { search, dateRange, pageSize, page } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const customers = await fetchCustomers({
  dateRange: parsedDateRange,
  searchTerm: search,
  pageSize: pageSize || 40,
  page: page || 1,
 });

 return (
  <Suspense fallback={<CustomerLoading />}>
   <CustomersContent
    data={customers.rows}
    totalPages={customers.totalPages}
    totalItems={customers.total}
   />
  </Suspense>
 );
};

export default CustomersPage;
