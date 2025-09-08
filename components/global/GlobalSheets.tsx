import { CityApiStructured } from "@/app/api/cities/route";
import { CustomersType } from "@/lib/types/customerTypes";
import { ProductsType } from "@/lib/types/productTypes";
import { use } from "react";
import CustomerSheet from "../pages/customers/CustomerSheet";
import OrderSheet from "../pages/orders/OrderSheet";
import ProductSheet from "../pages/products/ProductSheet";

const GlobalSheets = ({
 customerPromise,
 productsPromise,
 citiesPromise,
}: {
 customerPromise: Promise<CustomersType>;
 productsPromise: Promise<ProductsType>;
 citiesPromise: Promise<CityApiStructured>;
}) => {
 const customers = use(customerPromise);
 const products = use(productsPromise);
 const cities = use(citiesPromise);

 return (
  <>
   <CustomerSheet cities={cities.rows} />
   <OrderSheet customers={customers} products={products} cities={cities.rows} />
   <ProductSheet />
  </>
 );
};

export default GlobalSheets;
