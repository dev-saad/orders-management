import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getProducts } from "@/lib/supabase/actions/server/products";
import LoaderLayout from "./LoaderLayout";
import { EditCustomerSheet, NewCustomerSheet } from "./sheets/CustomerSheets";
import { EditOrderSheet, NewOrderSheet } from "./sheets/OrderSheets";
import { EditProductSheet, NewProductSheet } from "./sheets/ProductSheets";

const GlobalSheets = async () => {
 const customers = await getCustomers();
 const products = await getProducts({});
 return (
  <LoaderLayout>
   <EditCustomerSheet />
   <NewCustomerSheet />
   <NewProductSheet />
   <NewOrderSheet customers={customers} products={products} />
   <EditProductSheet />
   <EditOrderSheet products={products} />
  </LoaderLayout>
 );
};

export default GlobalSheets;
