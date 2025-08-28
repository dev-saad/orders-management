// app/dashboard/layout.tsx (server component)

import DashboardLayout from "@/components/global/DashboardLayout";
import GlobalSheets from "@/components/global/GlobalSheets";
import type { Metadata } from "next";
import { Suspense } from "react";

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
 return (
  <Suspense>
   <div suppressHydrationWarning>
    <DashboardLayout>
     <GlobalSheets />
     <div className="flex flex-col gap-7">{children}</div>
    </DashboardLayout>
   </div>
  </Suspense>
 );
}
