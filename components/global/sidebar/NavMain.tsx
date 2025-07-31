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
import { securedPath } from "@/lib/config";
import { cn } from "@/lib/utils";
import { CircleFadingPlusIcon, LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function NavMain({
 items,
}: {
 items: {
  title: string;
  url: string;
  icon?: LucideIcon;
 }[];
}) {
 const router = useRouter();
 const buildHref = useBuildHref();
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
        <DropdownMenuItem
         onClick={() => router.push(buildHref("newOrderSheet", true))}>
         New order
        </DropdownMenuItem>
        <DropdownMenuItem
         onClick={() => router.push(buildHref("newProductSheet", true))}>
         New product
        </DropdownMenuItem>
        <DropdownMenuItem
         onClick={() => router.push(buildHref("newCustomerSheet", true))}>
         New Customer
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
