"use client";

import EditCustomerForm from "@/components/pages/customers/EditCustomerForm";
import NewCustomerForm from "@/components/pages/customers/NewCustomerForm";
import { Sheet } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewCustomerSheet = () => {
 const [open, setOpen] = useQueryState("newCustomerSheet", {
  defaultValue: false,
 });
 return (
  <Sheet open={open} onOpenChange={setOpen} modal>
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
  removeParam: ["id"],
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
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
