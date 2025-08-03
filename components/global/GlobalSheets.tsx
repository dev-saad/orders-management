import LoaderLayout from "./LoaderLayout";
import { EditCustomerSheet, NewCustomerSheet } from "./sheets/CustomerSheets";
import { EditProductSheet, NewProductSheet } from "./sheets/ProductSheets";

const GlobalSheets = () => {
 // const customers = await getCustomers();
 // const products = await getProducts({});
 return (
  <LoaderLayout>
   <EditCustomerSheet />
   <NewCustomerSheet />
   <NewProductSheet />
   {/* <NewOrderSheet customers={customers} products={products} /> */}
   <EditProductSheet />
   {/* <EditOrderSheet products={products} /> */}
  </LoaderLayout>
 );
};

export default GlobalSheets;
