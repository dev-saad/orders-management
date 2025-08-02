import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { securedPath } from "@/lib/config";
import { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MenuItem = ({
 item,
}: {
 item: {
  title: string;
  url: string;
  icon?: LucideIcon;
 };
}) => {
 const pathname = usePathname();
 return (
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
 );
};

export default MenuItem;
