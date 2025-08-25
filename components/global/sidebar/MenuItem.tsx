import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MenuItem = ({
 item,
}: {
 item: {
  name: string;
  path: string;
  icon?: LucideIcon;
 };
}) => {
 const pathname = usePathname();
 return (
  <SidebarMenuItem key={item.name}>
   <SidebarMenuButton
    tooltip={item.name}
    className="duration-300"
    variant={pathname === `${item.path}` ? "activeLink" : "default"}
    asChild>
    <Link href={item.path}>
     {item.icon && <item.icon />}
     <span>{item.name}</span>
    </Link>
   </SidebarMenuButton>
  </SidebarMenuItem>
 );
};

export default MenuItem;
