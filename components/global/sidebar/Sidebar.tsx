"use client";

import {
 Sidebar,
 SidebarContent,
 SidebarFooter,
 SidebarHeader,
 SidebarMenu,
 SidebarMenuButton,
 SidebarMenuItem,
} from "@/components/ui/sidebar";
import { pathsName } from "@/lib/config";
import { fetchProfileById } from "@/lib/supabase/actions/client/profiles";
import { ProfileRow } from "@/lib/types/profileTypes";
import { User } from "@supabase/supabase-js";
import { LeafIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense, use, useCallback, useEffect, useState } from "react";
import NavbarSkeleton from "../Skeletons/NavbarSkeleton";
import { NavMain } from "./NavMain";
import { NavUser } from "./NavUser";

type AppSidebarProps = {
 isSidebarOpen: boolean;
 userPromise: Promise<User | null>;
} & React.ComponentProps<typeof Sidebar>;

export function AppSidebar({
 isSidebarOpen,
 userPromise,
 ...props
}: AppSidebarProps) {
 const user = use(userPromise);
 const [userDetails, setUserDetails] = useState<ProfileRow>();

 const loadProfile = useCallback(async (uid?: string | null) => {
  if (!uid) return;
  try {
   const data = await fetchProfileById(uid);
   setUserDetails(data ?? undefined);
  } catch (err) {
   // handle error as you prefer
   console.error("fetchProfileById failed", err);
  }
 }, []);

 useEffect(() => {
  if (!user) return; // user is undefined -> still loading; null -> explicit no-user
  // user is present
  loadProfile(user.id);
 }, [user, loadProfile]);

 if (!user?.email) {
  redirect("/");
 }
 const sidebarMenus = {
  user: {
   name: (
    (userDetails?.first_name ?? "") +
    " " +
    (userDetails?.last_name ?? "")
   ).trim(),
   email: user?.email,
   avatar: "/avatar.png",
  },
  navMain: pathsName,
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
  // navSecondary: [
  //  {
  //   title: "Subscription",
  //   url: "subscription",
  //   icon: SparkleIcon,
  //  },
  // ],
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
    <Suspense fallback={<NavbarSkeleton />}>
     <NavMain items={sidebarMenus.navMain} />
    </Suspense>
    {/* <NavDocuments items={sidebarMenus.documents} /> */}
    {/* <NavSecondary items={sidebarMenus.navSecondary} className="mt-auto" /> */}
   </SidebarContent>
   <SidebarFooter>
    <NavUser user={sidebarMenus.user} isSidebarOpen={isSidebarOpen} />
   </SidebarFooter>
  </Sidebar>
 );
}
