"use client";

import { cn } from "@/lib/utils";
import { LucideIcon, Trash2 } from "lucide-react";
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
interface Props {
 title?: string;
 subtitle?: string;
 Icon?: LucideIcon;
 onClick?: () => void;

 iconClassName?: string;
 titleClassName?: string;
 subtitleClassName?: string;
}

const DeleteAlertDialog = ({ title, subtitle, onClick }: Props) => {
 return (
  <AlertDialog>
   <AlertDialogTrigger asChild>
    <Button variant="destructiveOutline">
     <Trash2 />
     <span className="hidden md:block">Delete</span>
    </Button>
   </AlertDialogTrigger>
   <AlertDialogContent>
    <AlertDialogHeader>
     {title && <AlertDialogTitle>{title}</AlertDialogTitle>}
     {subtitle && <AlertDialogDescription>{subtitle}</AlertDialogDescription>}
    </AlertDialogHeader>
    <AlertDialogFooter>
     <AlertDialogCancel className={cn(buttonVariants({ variant: "ghost" }))}>
      Cancel
     </AlertDialogCancel>
     <AlertDialogAction
      className="bg-destructive hover:bg-destructive/70"
      onClick={onClick}>
      Delete
     </AlertDialogAction>
    </AlertDialogFooter>
   </AlertDialogContent>
  </AlertDialog>
 );
};

export default DeleteAlertDialog;
