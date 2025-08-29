"use client";

import { cn } from "@/lib/utils";
import { LucideIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import {
 AlertDialog,
 AlertDialogAction,
 AlertDialogCancel,
 AlertDialogContent,
 AlertDialogDescription,
 AlertDialogFooter,
 AlertDialogHeader,
 AlertDialogTitle,
 AlertDialogTrigger,
} from "../ui/alert-dialog";
import { Button, buttonVariants } from "../ui/button";
import Img from "./Image";
interface Props {
 title: string;
 subtitle: string;
 Icon?: LucideIcon;
 onClick?: () => void;
 iconClassName?: string;
 titleClassName?: string;
 subtitleClassName?: string;
 customOpen?: boolean;
 setCustomOpen?: (open: boolean) => void;
 noBtn?: boolean;
 alertBtn?: "steadfast";
}

const CustomAlertDialog = ({
 title,
 subtitle,
 onClick,
 customOpen,
 setCustomOpen,
 noBtn,
 alertBtn,
}: Props) => {
 const [open, setOpen] = useState(false);
 const openType = customOpen
  ? {
     open: customOpen,
     onOpenChange: setCustomOpen,
    }
  : {
     open: open,
     onOpenChange: setOpen,
    };
 return (
  <AlertDialog {...openType}>
   {!noBtn && (
    <AlertDialogTrigger asChild>
     <Button variant="destructiveOutline">
      <Trash2 />
      <span className="hidden md:block">Delete</span>
     </Button>
    </AlertDialogTrigger>
   )}
   <AlertDialogContent>
    <AlertDialogHeader>
     {title && <AlertDialogTitle>{title}</AlertDialogTitle>}
     {subtitle && <AlertDialogDescription>{subtitle}</AlertDialogDescription>}
    </AlertDialogHeader>
    <AlertDialogFooter>
     <AlertDialogCancel className={cn(buttonVariants({ variant: "ghost" }))}>
      Cancel
     </AlertDialogCancel>
     {alertBtn === "steadfast" ? (
      <AlertDialogAction
       className={cn("bg-steadfast dark:text-white")}
       onClick={onClick}>
       <Img src="/steadfast-logo.png" alt="steadfast-logo" className="size-5" />
       Send
      </AlertDialogAction>
     ) : (
      <AlertDialogAction
       className={cn(buttonVariants({ variant: "destructive" }))}
       onClick={onClick}>
       Delete
      </AlertDialogAction>
     )}
    </AlertDialogFooter>
   </AlertDialogContent>
  </AlertDialog>
 );
};

export default CustomAlertDialog;
