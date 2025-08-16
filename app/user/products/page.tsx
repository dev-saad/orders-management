import ProductsContent from "@/components/pages/products/ProductsContent";
import { getProducts } from "@/lib/supabase/actions/server/products";

const Products = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search, dateRange } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const products = await getProducts({
  searchTerm: search,
  dateRange: parsedDateRange,
 });
 console.log("Products fetched:", products);
 return <ProductsContent data={products} />;
};

export default Products;
