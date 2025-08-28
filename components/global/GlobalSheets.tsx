import { CityApiStructured } from "@/app/api/cities/route";
import { CustomersApiStructured } from "@/lib/types/customerTypes";
import { ProductsApiStructured } from "@/lib/types/productTypes";
import { use } from "react";
import CustomerSheet from "../pages/customers/CustomerSheet";
import OrderSheet from "../pages/orders/OrderSheet";
import ProductSheet from "../pages/products/ProductSheet";

const GlobalSheets = ({
 customerPromise,
 productsPromise,
 citiesPromise,
}: {
 customerPromise: Promise<CustomersApiStructured>;
 productsPromise: Promise<ProductsApiStructured>;
 citiesPromise: Promise<CityApiStructured>;
}) => {
 const customers = use(customerPromise);
 const products = use(productsPromise);
 const cities = use(citiesPromise);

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
