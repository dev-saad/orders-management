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
import { useBuildHref } from "@/hooks/useBuildHref";
import { cn } from "@/lib/utils";
import { CircleFadingPlusIcon, LucideIcon } from "lucide-react";
import Link from "next/link";
import MenuItem from "./MenuItem";

export function NavMain({
 items,
}: {
 items: {
  name: string;
  path: string;
  icon?: LucideIcon;
 }[];
}) {
 const buildHref = useBuildHref();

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
        <DropdownMenuItem asChild>
         <Link prefetch scroll={false} href={buildHref("orderSheet", true)}>
          New order
         </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
         <Link prefetch scroll={false} href={buildHref("productSheet", true)}>
          New product
         </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
         <Link prefetch scroll={false} href={buildHref("customerSheet", true)}>
          New customer
         </Link>
        </DropdownMenuItem>
       </DropdownMenuContent>
      </DropdownMenu>
     </SidebarMenuItem>
    </SidebarMenu>
    <SidebarMenu>
     {items.map((item) => (
      <MenuItem item={item} key={item.path} />
     ))}
    </SidebarMenu>
   </SidebarGroupContent>
  </SidebarGroup>
 );
}
