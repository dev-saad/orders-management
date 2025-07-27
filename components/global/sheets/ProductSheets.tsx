"use client";

import EditProductForm from "@/components/pages/products/EditProductForm";
import NewProductForm from "@/components/pages/products/NewProductForm";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewProductSheet = () => {
 const [open, setOpen] = useQueryState("newProductSheet", {
  defaultValue: false,
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <SheetTrigger className="sr-only">New product</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Add new product"
     description="Add a new product here. Click submit to add product to products list or
      click cancel if you don't want to add the product"
    />
    <NewProductForm type="sheet" />
   </CustomSheetContent>
  </Sheet>
 );
};

export const EditProductSheet = () => {
 const [open, setOpen] = useQueryState<boolean>("editProductSheet");
 const removeParam = useRemoveParam();
 return (
  <Sheet
   open={open}
   onOpenChange={(isOpen) => {
    if (open) {
     setOpen(true);
    }
    if (!isOpen) {
     removeParam(["id", "editProductSheet"]);
    }
   }}>
   <SheetTrigger className="sr-only">Edit product</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Edit product"
     description="Edit product details here."
    />
    <EditProductForm type="sheet" />
   </CustomSheetContent>
  </Sheet>
 );
};
