import { LucideIcon } from "lucide-react";

export interface SidebarMenusType {
 user: {
  name: string;
  email: string;
  avatar: string;
 };
 navMain: {
  title: string;
  url: string;
  icon: LucideIcon;
 }[];
}
