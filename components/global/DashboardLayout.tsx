"use client";
import { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import React, { ReactNode, useEffect, useState } from "react";
import { SidebarInset, SidebarProvider } from "../ui/sidebar";
import { Toaster } from "../ui/sonner";
import DashboardHeader from "./DashboardHeader";
import Footer from "./Footer";
import { AppSidebar } from "./sidebar/Sidebar";

const DashboardLayout = ({
 children,
 userPromise,
 ...props
}: {
 children: ReactNode;
 userPromise: Promise<User | null>;
}) => {
 const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
 const router = useRouter();
 useEffect(() => {
  const scrollY = window.scrollY;

  requestAnimationFrame(() => {
   window.scrollTo(0, scrollY);
  });
 }, [router]);
 return (
  <SidebarProvider
   style={
    {
     "--header-height": "calc(var(--spacing) * 12)",
    } as React.CSSProperties
   }
   open={isSidebarOpen}
   onOpenChange={(open) => setIsSidebarOpen(open)}
   {...props}>
   <AppSidebar
    variant="inset"
    isSidebarOpen={isSidebarOpen}
    userPromise={userPromise}
   />
   <SidebarInset>
    <DashboardHeader />
    <div className="flex flex-1 flex-col">
     <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 px-4 lg:px-10 py-8 print:py-0">
       {children}
      </div>
     </div>
    </div>
    <Footer />
    <Toaster richColors position="top-center" />
   </SidebarInset>
  </SidebarProvider>
 );
};

export default DashboardLayout;
