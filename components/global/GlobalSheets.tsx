import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getProducts } from "@/lib/supabase/actions/server/products";
import { EditCustomerSheet, NewCustomerSheet } from "./sheets/CustomerSheets";
import { EditOrderSheet, NewOrderSheet } from "./sheets/OrderSheets";
import { EditProductSheet, NewProductSheet } from "./sheets/ProductSheets";

const GlobalSheets = async () => {
 const customers = await getCustomers({ page: 0, pageSize: 0 });
 const products = await getProducts({ page: 0, pageSize: 0 });
 return (
  <>
   <EditCustomerSheet />
   <NewCustomerSheet />
   <NewProductSheet />
   <NewOrderSheet customers={customers.rows} products={products.rows} />
   <EditProductSheet />
   <EditOrderSheet products={products.rows} customers={customers.rows} />
  </>
 );
};

export default GlobalSheets;
