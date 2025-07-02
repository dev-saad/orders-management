"use client";

import ProductsInputs from "@/components/products/ProductsInputs";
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
    <ProductsInputs type="sheet" className="flex-1" />
   </CustomSheetContent>
  </Sheet>
 );
};
