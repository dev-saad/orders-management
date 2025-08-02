// app/dashboard/layout.tsx (server component)
import ClientLayout from "@/components/global/ClientLayout";
import DashboardLayout from "@/components/global/DashboardLayout";
import {
 EditCustomerSheet,
 NewCustomerSheet,
} from "@/components/global/sheets/CustomerSheets";
import {
 EditOrderSheet,
 NewOrderSheet,
} from "@/components/global/sheets/OrderSheets";
import {
 EditProductSheet,
 NewProductSheet,
} from "@/components/global/sheets/ProductSheets";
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

export default async function RootLayout({
 children,
}: {
 children: React.ReactNode;
}) {
 const customers = await getCustomers();
 const products = await getProducts({});

 return (
  <DashboardLayout>
   <EditCustomerSheet />
   <NewCustomerSheet />
   <NewProductSheet />
   <NewOrderSheet customers={customers} products={products} />
   <EditProductSheet />
   <EditOrderSheet products={products} />
   <ClientLayout>
    <div className="flex flex-col gap-7">{children}</div>
   </ClientLayout>
  </DashboardLayout>
 );
}
