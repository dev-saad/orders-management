import ProductsContent from "@/components/pages/products/ProductsContent";
import {
 fetchCategories,
 fetchProducts,
} from "@/lib/supabase/actions/client/products";
import { redirect } from "next/navigation";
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
 const categories = await fetchCategories();
 const products = await fetchProducts({
  searchTerm: search,
  dateRange: parsedDateRange,
  page: page || 1,
  pageSize: pageSize || 40,
  category: category,
 });

 if (!products.rows) {
  redirect("orders");
 }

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
