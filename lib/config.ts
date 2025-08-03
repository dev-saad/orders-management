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

export const PAYMENT_FREQUENCIES = ["monthly", "yearly"];

export interface PricingTier {
 name: string;
 id: string;
 price: Record<string, number | string>;
 description: string;
 features: string[];
 cta: string;
 highlighted?: boolean;
 popular?: boolean;
}

export const TIERS: PricingTier[] = [
 {
  id: "individuals",
  name: "Individuals",
  price: {
   monthly: 20,
   yearly: 16,
  },
  description: "For your hobby projects",
  features: [
   "Free email alerts",
   "3-minute checks",
   "Automatic data enrichment",
   "10 monitors",
   "Up to 3 seats",
  ],
  cta: "Get started",
  popular: true,
 },
];
