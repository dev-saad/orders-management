"use client";

import { buttonVariants } from "@/components/ui/button";
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
 SidebarGroup,
 SidebarGroupContent,
 SidebarMenu,
 SidebarMenuButton,
 SidebarMenuItem,
} from "@/components/ui/sidebar";
import { securedPath } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/globalStore";
import { CircleFadingPlusIcon, LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavMain({
 items,
}: {
 items: {
  title: string;
  url: string;
  icon?: LucideIcon;
 }[];
}) {
 const setIsNewOrderSheetOpen = useGlobalStore(
  (state) => state.setIsNewOrderSheetOpen
 );
 const setIsNewProductSheetOpen = useGlobalStore(
  (state) => state.setIsNewProductSheetOpen
 );
 const pathname = usePathname();
 return (
  <SidebarGroup>
   <SidebarGroupContent className="flex flex-col gap-2">
    <SidebarMenu>
     <SidebarMenuItem className="flex items-center gap-2">
      <DropdownMenu>
       <SidebarMenuButton
        tooltip="Quick Create"
        className={cn(
         buttonVariants({ variant: "outline" }),
         "justify-start min-w-8 border-0 ring-1 ring-border"
        )}
        asChild>
        <DropdownMenuTrigger>
         <CircleFadingPlusIcon />
         <span>Quick add</span>
        </DropdownMenuTrigger>
       </SidebarMenuButton>
       <DropdownMenuContent className="w-56 rounded-lg">
        <DropdownMenuItem onClick={() => setIsNewOrderSheetOpen(true)}>
         New order
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setIsNewProductSheetOpen(true)}>
         New product
        </DropdownMenuItem>
       </DropdownMenuContent>
      </DropdownMenu>
     </SidebarMenuItem>
    </SidebarMenu>
    <SidebarMenu>
     {items.map((item) => (
      <SidebarMenuItem key={item.title}>
       <SidebarMenuButton
        tooltip={item.title}
        className="duration-300"
        variant={
         pathname === `${securedPath}/${item.url}` ? "activeLink" : "default"
        }
        asChild>
        <Link href={item.url}>
         {item.icon && <item.icon />}
         <span>{item.title}</span>
        </Link>
       </SidebarMenuButton>
      </SidebarMenuItem>
     ))}
    </SidebarMenu>
   </SidebarGroupContent>
  </SidebarGroup>
 );
}
