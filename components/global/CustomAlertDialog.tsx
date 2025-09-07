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
 onCancel?: () => void;
 alertBtn?: {
  name: string;
  Icon?: LucideIcon;
  Img?: string;
  className?: string;
 };
 cancelBtn?: {
  name: string;
  Icon?: LucideIcon;
  Img?: string;
  className?: string;
 };
}

const CustomAlertDialog = ({
 title,
 subtitle,
 onClick,
 customOpen,
 setCustomOpen,
 noBtn,
 alertBtn,
 cancelBtn,
 onCancel,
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
     <AlertDialogCancel
      className={cn(
       !!cancelBtn ? cancelBtn?.className : buttonVariants({ variant: "ghost" })
      )}
      onClick={onCancel}>
      {!!cancelBtn ? (
       <>
        {cancelBtn?.Icon && <cancelBtn.Icon />}
        {cancelBtn?.Img && (
         <Img src={cancelBtn.Img} alt="alert-btn-img" className="size-5" />
        )}
        {cancelBtn?.name}
       </>
      ) : (
       "Cancel"
      )}
     </AlertDialogCancel>

     <AlertDialogAction
      className={cn(
       alertBtn
        ? alertBtn?.className
        : buttonVariants({ variant: "destructive" })
      )}
      onClick={onClick}>
      {!!alertBtn ? (
       <>
        {alertBtn?.Icon && <alertBtn.Icon />}
        {alertBtn?.Img && (
         <Img src={alertBtn.Img} alt="alert-btn-img" className="size-5" />
        )}
        {alertBtn?.name}
       </>
      ) : (
       "Delete"
      )}
     </AlertDialogAction>
    </AlertDialogFooter>
   </AlertDialogContent>
  </AlertDialog>
 );
};

export default CustomAlertDialog;
