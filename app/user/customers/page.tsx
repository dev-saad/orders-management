import CustomersContent from "@/components/pages/customers/CustomersContent";
import { getCustomers } from "@/lib/supabase/actions/server/customers";

const CustomersPage = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search, dateRange } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));

 const customers = await getCustomers({
  dateRange: parsedDateRange,
  searchTerm: search,
 });
 return (
  <CustomersContent data={customers.rows} totalPages={customers.totalPages} />
 );
};

export default CustomersPage;
