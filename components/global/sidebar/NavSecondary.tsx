"use client";

import * as React from "react";

import {
 SidebarGroup,
 SidebarGroupContent,
 SidebarMenu,
} from "@/components/ui/sidebar";
import { LucideIcon } from "lucide-react";
import MenuItem from "./MenuItem";

export function NavSecondary({
 items,
 ...props
}: {
 items: {
  name: string;
  path: string;
  icon?: LucideIcon;
 }[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
 return (
  <SidebarGroup {...props}>
   <SidebarGroupContent>
    <SidebarMenu>
     {items.map((item) => (
      <MenuItem item={item} key={item.path} />
     ))}
    </SidebarMenu>
   </SidebarGroupContent>
  </SidebarGroup>
 );
}
