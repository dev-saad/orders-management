"use client";

import EditCustomerForm from "@/components/pages/customers/EditCustomerForm";
import NewCustomerForm from "@/components/pages/customers/NewCustomerForm";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewCustomerSheet = () => {
 const [open, setOpen] = useQueryState("newCustomerSheet", {
  defaultValue: false,
  prefetchToggle: true,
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
  prefetchToggle: true,
  removeParam: ["id"],
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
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
