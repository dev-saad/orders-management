"use client";

import * as React from "react";

import {
 Sidebar,
 SidebarContent,
 SidebarFooter,
 SidebarHeader,
 SidebarMenu,
 SidebarMenuButton,
 SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
 CircleGaugeIcon,
 LeafIcon,
 ScrollTextIcon,
 SparkleIcon,
 SquareChartGanttIcon,
 UsersIcon,
} from "lucide-react";
import { NavMain } from "./NavMain";
import { NavSecondary } from "./NavSecondary";
import { NavUser } from "./NavUser";

type AppSidebarProps = {
 isSidebarOpen: boolean;
} & React.ComponentProps<typeof Sidebar>;

export function AppSidebar({ isSidebarOpen, ...props }: AppSidebarProps) {
 const sidebarMenus = {
  user: {
   name: "shadcn",
   email: "m@example.com",
   avatar: "/avatar.png",
  },
  navMain: [
   {
    title: "Dashboard",
    url: "dashboard",
    icon: CircleGaugeIcon,
   },
   {
    title: "Orders",
    url: "orders",
    icon: ScrollTextIcon,
   },
   {
    title: "Products",
    url: "products",
    icon: SquareChartGanttIcon,
   },
   {
    title: "Customers",
    url: "customers",
    icon: UsersIcon,
   },
  ],
  // navClouds: [
  //  {
  //   title: "Capture",
  //   icon: IconCamera,
  //   isActive: true,
  //   url: "#",
  //   items: [
  //    {
  //     title: "Active Proposals",
  //     url: "#",
  //    },
  //    {
  //     title: "Archived",
  //     url: "#",
  //    },
  //   ],
  //  },
  //  {
  //   title: "Proposal",
  //   icon: IconFileDescription,
  //   url: "#",
  //   items: [
  //    {
  //     title: "Active Proposals",
  //     url: "#",
  //    },
  //    {
  //     title: "Archived",
  //     url: "#",
  //    },
  //   ],
  //  },
  //  {
  //   title: "Prompts",
  //   icon: IconFileAi,
  //   url: "#",
  //   items: [
  //    {
  //     title: "Active Proposals",
  //     url: "#",
  //    },
  //    {
  //     title: "Archived",
  //     url: "#",
  //    },
  //   ],
  //  },
  // ],
  navSecondary: [
   {
    title: "Subscription",
    url: "subscription",
    icon: SparkleIcon,
   },
  ],
  // documents: [
  //  {
  //   name: "Data Library",
  //   url: "#",
  //   icon: DatabaseIcon,
  //  },
  //  {
  //   name: "Reports",
  //   url: "#",
  //   icon: ClipboardListIcon,
  //  },
  //  {
  //   name: "Word Assistant",
  //   url: "#",
  //   icon: FileIcon,
  //  },
  // ],
 };
 return (
  <Sidebar collapsible="icon" {...props}>
   <SidebarHeader>
    <SidebarMenu>
     <SidebarMenuItem>
      <SidebarMenuButton
       asChild
       className="data-[slot=sidebar-menu-button]:!p-1.5">
       <a href="#">
        <LeafIcon className="!size-5" />
        <span className="text-base font-semibold">Om Inc.</span>
       </a>
      </SidebarMenuButton>
     </SidebarMenuItem>
    </SidebarMenu>
   </SidebarHeader>
   <SidebarContent>
    <NavMain items={sidebarMenus.navMain} />
    {/* <NavDocuments items={sidebarMenus.documents} /> */}
    <NavSecondary items={sidebarMenus.navSecondary} className="mt-auto" />
   </SidebarContent>
   <SidebarFooter>
    <NavUser user={sidebarMenus.user} isSidebarOpen={isSidebarOpen} />
   </SidebarFooter>
  </Sidebar>
 );
}
