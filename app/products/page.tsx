import ProductsInputs from "@/components/products/ProductsInputs";
import ProductsTable from "@/components/products/ProductsTable";
import { Separator } from "@/components/ui/separator";
import { getProducts } from "@/lib/supabase/actions/products";

const Products = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search, dateRange } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(dateRange);
 const products = await getProducts({
  searchTerm: search,
  dateRange: parsedDateRange,
 });
 return (
  <div>
   <div className="container flex flex-col gap-7">
    <ProductsInputs />
    <Separator />
    <ProductsTable data={products} />
   </div>
  </div>
 );
};

export default Products;
