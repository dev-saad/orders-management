// app/dashboard/layout.tsx (server component)

import DashboardLayout from "@/components/global/DashboardLayout";
import GlobalSheets from "@/components/global/GlobalSheets";
import TimezoneReporter from "@/components/system/TimezoneReporter";
import { getCities } from "@/lib/api/server/location";
import { fetchAllCustomers } from "@/lib/supabase/actions/client/customers";
import { fetchAllProducts } from "@/lib/supabase/actions/client/products";
import { getUser } from "@/lib/supabase/actions/server/user";
import type { Metadata } from "next";

const defaultUrl = process.env.NEXT_PUBLIC_VERCEL_URL
 ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
 : "http://localhost:3000";

export const metadata: Metadata = {
 metadataBase: new URL(defaultUrl),
 title: "Next.js and Supabase Starter Kit",
 description: "The fastest way to build apps with Next.js and Supabase",
};

export default function RootLayout({
 children,
}: {
 children: React.ReactNode;
}) {
 const customersPromise = fetchAllCustomers();
 const productsPromise = fetchAllProducts({
  data:
   "id, name, alternative_name, selling_price, in_stock, variants: product_variants(id, name, option_name, selling_price_delta, selling_price, in_stock)",
 });
 const citiesPromise = getCities();
 const userPromise = getUser();

 return (
  <div suppressHydrationWarning>
   <DashboardLayout userPromise={userPromise}>
    <TimezoneReporter />
    <GlobalSheets
     customerPromise={customersPromise}
     productsPromise={productsPromise}
     citiesPromise={citiesPromise}
    />
    <div className="">{children}</div>
   </DashboardLayout>
  </div>
 );
}
