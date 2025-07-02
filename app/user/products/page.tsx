import ProductsContent from "@/components/products/ProductsContent";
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
  <div className="flex flex-col gap-7">
   <ProductsContent data={products} />
  </div>
 );
};

export default Products;
