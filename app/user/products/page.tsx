import ProductsContent from "@/components/pages/products/ProductsContent";
import { getProducts } from "@/lib/supabase/actions/server/products";
import { Suspense } from "react";

const Products = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  page: number;
 }>;
}) => {
 const { search, dateRange, page } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const products = await getProducts({
  searchTerm: search,
  dateRange: parsedDateRange,
  page: page | 1,
  pageSize: 40,
 });
 console.log("Products fetched:", products);
 return (
  <Suspense>
   <ProductsContent data={products.rows} totalPages={products.totalPages} />
  </Suspense>
 );
};

export default Products;
