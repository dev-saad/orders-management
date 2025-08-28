import { City } from "country-state-city";
import {
 CircleGaugeIcon,
 ScrollTextIcon,
 SquareChartGanttIcon,
 UsersIcon,
} from "lucide-react";

export const cities = City.getCitiesOfCountry("BD")?.map((city) => ({
 label: city.name,
 value: city.name,
}));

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
  description: "If you have only one business",
  features: [
   "Free email alerts",
   "Keep track of your orders, products and customers",
   "Basic analytics",
  ],
  cta: "Get started",
 },
 {
  id: "corporation",
  name: "Corporation",
  price: {
   monthly: 32,
   yearly: 27,
  },
  description: "If you have multiple businesses",
  features: [
   "Free email alerts",
   "Keep track of your orders, products and customers",
   "Keep track of your businesses sales",
   "Compare your businesses profits, sales, etc",
   "Access to our AI",
   "Advance analytics",
  ],
  cta: "Get started",
  popular: true,
 },
];
