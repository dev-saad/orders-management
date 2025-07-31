"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuGroup,
 DropdownMenuItem,
 DropdownMenuLabel,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
 SidebarMenu,
 SidebarMenuButton,
 SidebarMenuItem,
 useSidebar,
} from "@/components/ui/sidebar";
import { loginPath } from "@/lib/config";
import { logout } from "@/lib/supabase/actions/server/user";
import { EllipsisVerticalIcon, LogOutIcon, SparkleIcon } from "lucide-react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { toast } from "sonner";

export function NavUser({
 user,
 isSidebarOpen,
}: {
 user: {
  name: string;
  email: string;
  avatar: string;
 };
 isSidebarOpen: boolean;
}) {
 const router = useRouter();
 const { isMobile } = useSidebar();

 return (
  <SidebarMenu>
   <SidebarMenuItem>
    <DropdownMenu>
     <DropdownMenuTrigger asChild>
      <SidebarMenuButton
       size="lg"
       className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
       <Avatar className="h-8 w-8 rounded-lg grayscale">
        <AvatarImage src={user.avatar} alt={user.name} />
        <AvatarFallback className="rounded-lg">CN</AvatarFallback>
       </Avatar>
       <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{user.name}</span>
        <span className="text-muted-foreground truncate text-xs">
         {user.email}
        </span>
       </div>
       <EllipsisVerticalIcon className="ml-auto size-4" />
      </SidebarMenuButton>
     </DropdownMenuTrigger>
     <DropdownMenuContent
      className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
      side={isMobile ? "bottom" : "right"}
      align="end"
      sideOffset={4}>
      {!isSidebarOpen && (
       <>
        <DropdownMenuLabel className="p-0 font-normal">
         <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
          <Avatar className="h-8 w-8 rounded-lg">
           <AvatarImage src={user.avatar} alt={user.name} />
           <AvatarFallback className="rounded-lg">CN</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
           <span className="truncate font-medium">{user.name}</span>
           <span className="text-muted-foreground truncate text-xs">
            {user.email}
           </span>
          </div>
         </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
       </>
      )}
      <DropdownMenuGroup>
       {/* <DropdownMenuItem>
        <User2 />
        Account
       </DropdownMenuItem>
       <DropdownMenuItem>
        <CreditCardIcon />
        Billing
       </DropdownMenuItem> */}
       <DropdownMenuItem asChild>
        <Link href="subscription">
         <SparkleIcon />
         Subscription
        </Link>
       </DropdownMenuItem>
       {/* <DropdownMenuItem>
        <MessageSquareDotIcon />
        Notifications
       </DropdownMenuItem> */}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem
       onClick={async () => {
        toast.loading("Login out", { id: "log-out" });
        await logout().then(() => {
         router.refresh();
         toast.success("Logged out successfully", { id: "log-out" });
         redirect(loginPath);
        });
       }}>
       <LogOutIcon />
       Log out
      </DropdownMenuItem>
     </DropdownMenuContent>
    </DropdownMenu>
   </SidebarMenuItem>
  </SidebarMenu>
 );
}
