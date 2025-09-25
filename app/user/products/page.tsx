import ProductsContent from "@/components/pages/products/ProductsContent";
import {
 getCategories,
 getProducts,
} from "@/lib/supabase/actions/server/products";
import { Suspense } from "react";
import OrderLoading from "../orders/loading";

const Products = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  page: number;
  category: string;
  pageSize: number;
 }>;
}) => {
 const { search, dateRange, page, category, pageSize } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const categories = await getCategories();
 const products = await getProducts({
  searchTerm: search,
  dateRange: parsedDateRange,
  page: page || 1,
  pageSize: pageSize || 40,
  category: category,
  toBeFetchData:
   "id, product_code, name, selling_price, in_stock, variants: product_variants (id,name,option_name,selling_price,in_stock), category: category_id(id, name)",
 });
 return (
  <Suspense fallback={<OrderLoading />}>
   <ProductsContent
    data={products.rows}
    categories={categories}
    totalPages={products.totalPages}
    totalItems={products.total}
   />
  </Suspense>
 );
};

export default Products;
