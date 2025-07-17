"use client";

import EditProductFrom from "@/components/products/EditProductFrom";
import NewProductFrom from "@/components/products/NewProductFrom";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useGlobalStore } from "@/store/globalStore";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewProductSheet = () => {
 const setIsNewProductSheetOpen = useGlobalStore(
  (state) => state.setIsNewProductSheetOpen
 );
 const isNewProductSheetOpen = useGlobalStore(
  (state) => state.isNewProductSheetOpen
 );
 return (
  <Sheet open={isNewProductSheetOpen} onOpenChange={setIsNewProductSheetOpen}>
   <SheetTrigger className="sr-only">New product</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Add new product"
     description="Add a new product here. Click submit to add product to products list or
      click cancel if you don't want to add the product"
    />
    <NewProductFrom type="sheet" />
   </CustomSheetContent>
  </Sheet>
 );
};

export const EditProductSheet = () => {
 const setIsEditProductSheetOpen = useGlobalStore(
  (state) => state.setIsEditProductSheetOpen
 );
 const isEditProductSheetOpen = useGlobalStore(
  (state) => state.isEditProductSheetOpen
 );
 return (
  <Sheet open={isEditProductSheetOpen} onOpenChange={setIsEditProductSheetOpen}>
   <SheetTrigger className="sr-only">Edit product</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Edit product"
     description="Edit product details here."
    />
    <EditProductFrom type="sheet" />
   </CustomSheetContent>
  </Sheet>
 );
};
