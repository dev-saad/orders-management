import { continuous } from "@number-flow/react";
import { City } from "country-state-city";
import {
 ChartAreaIcon,
 CircleGaugeIcon,
 ScrollTextIcon,
 SquareChartGanttIcon,
 UsersIcon,
} from "lucide-react";

export const cities = City.getCitiesOfCountry("BD")?.map((city) => ({
 label: city.name,
 value: city.name,
}));

export const NumberFlowPrice = {
 format: {
  style: "currency",
  currency: "BDT",
  trailingZeroDisplay: "stripIfInteger",
  currencyDisplay: "narrowSymbol",
 },
 locales: "en-BD",
 className: "inline-flex items-center flex-row-reverse",
 plugins: [continuous],
};

export const securedPath = "/user";
export const loginPath = "/auth/login";
export const signupPath = "/auth/sign-up";
export const orderSheetParam = "orderSheet";
export const customerSheetParam = "customerSheet";
export const productSheetParam = "productSheet";

export const pathsName = [
 {
  name: "Dashboard",
  path: `${securedPath}/dashboard`,
  icon: CircleGaugeIcon,
 },
 {
  name: "Orders",
  path: `${securedPath}/orders`,
  icon: ScrollTextIcon,
 },
 {
  name: "Products",
  path: `${securedPath}/products`,
  icon: SquareChartGanttIcon,
 },
 {
  name: "Customers",
  path: `${securedPath}/customers`,
  icon: UsersIcon,
 },
 {
  name: "Analytics",
  path: `${securedPath}/analytics`,
  icon: ChartAreaIcon,
 },
];

export const ordersData = `
  id,
  invoice,
  delivery_address,
  delivery_city,
  delivery_city_id,
  delivery_area,
  delivery_area_id,
  status,
  total,
  profit,
  created_at,
  updated_at,
  delivery_charge,
  discount,
  subtotal,
  paid,
  due,
  steadfast_id,
  note,
  printed,
  customer:customers!inner(id, name, phone, alternative_phone, address, city),
  order_items (
    id,
    quantity,
    product:product_id (id, product_code, name, selling_price, buying_price, packaging_cost, extra_cost, in_stock),
    variants,
    selling_price,
    total,
    profit
  ),
  user:profiles!orders_user_id_fkey(id, email, first_name, last_name)
`;

export const productData = `
  *,
  category: category_id(id, name),
  variants: product_variants (
    id,
    name,
    option_name,
    buying_price_delta,
    selling_price_delta,
    buying_price,
    selling_price,
    wp_variant_id,
    in_stock,
    total_cost,
    profit
  )`;

export const customerData =
 "id, name, phone, alternative_phone, address, city, city_id, area, area_id, created_at";

export const defaultUrl = process.env.LOCALHOST
 ? process.env.LOCALHOST
 : `https://orders-management-liart.vercel.app`;
