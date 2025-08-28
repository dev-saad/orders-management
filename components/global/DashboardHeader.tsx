"use client";

import { pathsName } from "@/lib/config";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Separator } from "../ui/separator";
import { SidebarTrigger } from "../ui/sidebar";
import { Skeleton } from "../ui/skeleton";

const DashboardHeader = () => {
 const pathname = usePathname();
 const [title, setTitle] = useState("");
 useEffect(() => {
  pathsName.map(({ path, name }) => {
   if (pathname === path) setTitle(name);
  });
 }, [pathname]);
 return (
  <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) px-4 sticky top-0 bg-background z-50 rounded-t-xl print:hidden">
   <SidebarTrigger className="-ml-1" />
   <Separator
    orientation="vertical"
    className="data-[orientation=vertical]:h-6"
   />
   <h2 className="font-medium">{title || <Skeleton className="h-6 w-20" />}</h2>
  </header>
 );
};

export default DashboardHeader;
