import ProductsContent from "@/components/pages/products/ProductsContent";
import {
 getCategories,
 getProducts,
} from "@/lib/supabase/actions/server/products";
import { redirect } from "next/navigation";

const Products = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
  page: number;
  category: string;
 }>;
}) => {
 const { search, dateRange, page, category } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(decodeURIComponent(dateRange));
 const [categories, products] = await Promise.all([
  getCategories(),
  getProducts({
   searchTerm: search,
   dateRange: parsedDateRange,
   page: page || 1,
   pageSize: 40,
   category: category,
  }),
 ]);
 if (!products.rows) {
  redirect("orders");
 }

 console.log(products.rows);
 return (
  <>
   <ProductsContent
    data={products.rows}
    categories={categories}
    totalPages={products.totalPages}
   />
  </>
 );
};

export default Products;
