"use client";

import OrderInputs from "@/components/orders/OrderInputs";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { CustomerType } from "@/lib/types/customerTypes";
import { ProductType } from "@/lib/types/productTypes";
import { useGlobalStore } from "@/store/globalStore";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

const NewOrderSheet = ({
 customers,
 products,
}: {
 customers: CustomerType[];
 products: ProductType[];
}) => {
 const setIsNewOrderSheetOpen = useGlobalStore(
  (state) => state.setIsNewOrderSheetOpen
 );
 const isNewOrderSheetOpen = useGlobalStore(
  (state) => state.isNewOrderSheetOpen
 );
 return (
  <Sheet open={isNewOrderSheetOpen} onOpenChange={setIsNewOrderSheetOpen}>
   <SheetTrigger className="sr-only">New order</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Add new order"
     description="Create a new order here. Click submit to add oreder to order list or
      click cancel if you don't want to add the order"
    />
    <OrderInputs
     customers={customers}
     products={products}
     type="sheet"
     className="flex-1"
    />
   </CustomSheetContent>
  </Sheet>
 );
};

export default NewOrderSheet;
