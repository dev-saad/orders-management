"use client";

import EditCustomerForm from "@/components/pages/customers/EditCustomerForm";
import NewCustomerForm from "@/components/pages/customers/NewCustomerForm";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewCustomerSheet = () => {
 const [open, setOpen] = useQueryState("newCustomerSheet", {
  defaultValue: false,
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <SheetTrigger className="sr-only">New customer</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Add new customer"
     description="Add a new customer details"
    />
    <NewCustomerForm />
   </CustomSheetContent>
  </Sheet>
 );
};

export const EditCustomerSheet = () => {
 const [open, setOpen] = useQueryState<boolean>("editCustomerSheet", {
  defaultValue: false,
 });
 const removeParam = useRemoveParam();
 return (
  <Sheet
   open={open}
   onOpenChange={(isOpen) => {
    if (open) {
     setOpen(true);
    }
    if (!isOpen) {
     removeParam(["id", "editCustomerSheet"]);
    }
   }}>
   <SheetTrigger className="sr-only">Edit customer</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Edit customer"
     description="Edit customer details"
    />
    <EditCustomerForm />
   </CustomSheetContent>
  </Sheet>
 );
};
