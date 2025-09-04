import CustomersContent from "@/components/pages/customers/CustomersContent";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { redirect } from "next/navigation";

const CustomersPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  pageSize: number;
 }>;
}) => {
 const { search, dateRange, pageSize } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const customers = await getCustomers({
  dateRange: parsedDateRange,
  searchTerm: search,
 });

 if (!pageSize) {
  redirect("?pageSize=40");
 }

 return (
  <CustomersContent
   data={customers.rows}
   totalPages={customers.totalPages}
   totalItems={customers.total}
  />
 );
};

export default CustomersPage;
