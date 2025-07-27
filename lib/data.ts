import { City } from "country-state-city";

export const cities = City.getCitiesOfCountry("BD")?.map((city) => ({
 label: city.name,
 value: city.name,
}));

export const securedPath = "/user";
export const loginPath = "/auth/login";
export const signupPath = "/auth/sign-up";

export const pathsName = [
 {
  path: securedPath + "/dashboard",
  name: "Dashboard",
 },
 {
  path: securedPath + "/orders",
  name: "Orders",
 },
 {
  path: securedPath + "/products",
  name: "Products",
 },
 {
  path: securedPath + "/customers",
  name: "Customers",
 },
];
