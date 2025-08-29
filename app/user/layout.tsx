// app/dashboard/layout.tsx (server component)

import DashboardLayout from "@/components/global/DashboardLayout";
import GlobalSheets from "@/components/global/GlobalSheets";
import { getCities } from "@/lib/server/location";
import { getCustomers } from "@/lib/supabase/actions/server/customers";
import { getProducts } from "@/lib/supabase/actions/server/products";
import type { Metadata } from "next";

const defaultUrl = process.env.VERCEL_URL
 ? `https://${process.env.VERCEL_URL}`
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
 const customersPromise = getCustomers({ page: 0, pageSize: 0 });
 const productsPromise = getProducts({ page: 0, pageSize: 0 });
 const citiesPromise = getCities();

 return (
  <div suppressHydrationWarning>
   <DashboardLayout>
    <GlobalSheets
     customerPromise={customersPromise}
     productsPromise={productsPromise}
     citiesPromise={citiesPromise}
    />
    <div className="flex flex-col gap-7">{children}</div>
   </DashboardLayout>
  </div>
 );
}
