import { getPathaoCities } from "@/lib/pathao";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getProducts } from "@/lib/supabase/actions/server/products";
import OrderSheet from "../pages/orders/OrderSheet";
import { EditCustomerSheet, NewCustomerSheet } from "./sheets/CustomerSheets";
import { EditProductSheet, NewProductSheet } from "./sheets/ProductSheets";

const GlobalSheets = async () => {
 const customers = await getCustomers({ page: 0, pageSize: 0 });
 const products = await getProducts({ page: 0, pageSize: 0 });
 const cities = await getPathaoCities();

 return (
  <>
   <EditCustomerSheet />
   <NewCustomerSheet />
   <NewProductSheet />
   <OrderSheet
    customers={customers.rows}
    products={products.rows}
    cities={cities.cities}
   />
   <EditProductSheet />
   {/* <EditOrderSheet products={products.rows} customers={customers.rows} /> */}
  </>
 );
};

export default GlobalSheets;
