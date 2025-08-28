import { getCities } from "@/lib/server/location";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getProducts } from "@/lib/supabase/actions/server/products";
import CustomerSheet from "../pages/customers/CustomerSheet";
import OrderSheet from "../pages/orders/OrderSheet";
import ProductSheet from "../pages/products/ProductSheet";

const GlobalSheets = async () => {
 const customers = await getCustomers({ page: 0, pageSize: 0 });
 const products = await getProducts({ page: 0, pageSize: 0 });
 const cities = await getCities();

 return (
  <>
   <CustomerSheet cities={cities.rows} />
   <OrderSheet
    customers={customers.rows}
    products={products.rows}
    cities={cities.rows}
   />
   <ProductSheet />
   {/* <EditOrderSheet products={products.rows} customers={customers.rows} /> */}
  </>
 );
};

export default GlobalSheets;
