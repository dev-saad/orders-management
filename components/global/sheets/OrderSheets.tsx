"use client";

import EditOrderForm from "@/components/orders/EditOrderForm";
import NewOrderFrom from "@/components/orders/NewOrderFrom";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { CustomerType } from "@/lib/types/customerTypes";
import { ProductType } from "@/lib/types/productTypes";
import { useGlobalStore } from "@/store/globalStore";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewOrderSheet = ({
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
     description="Create a new order here. Click submit to add order to the order list or
      click cancel if you don't want to add the order"
    />
    <NewOrderFrom
     customers={customers}
     products={products}
     type="sheet"
     className="flex-1"
    />
   </CustomSheetContent>
  </Sheet>
 );
};

export const EditOrderSheet = ({ products }: { products: ProductType[] }) => {
 const setEditOrderId = useGlobalStore((state) => state.setEditOrderId);
 const setIsEditOrderSheetOpen = useGlobalStore(
  (state) => state.setIsEditOrderSheetOpen
 );
 const isEditOrderSheetOpen = useGlobalStore(
  (state) => state.isEditOrderSheetOpen
 );
 return (
  <Sheet
   open={isEditOrderSheetOpen}
   onOpenChange={(value) => {
    setIsEditOrderSheetOpen(value);
    if (value === false) {
     setEditOrderId!(undefined);
    }
   }}>
   <SheetTrigger className="sr-only">Edit order</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader title="Edit order" description="Edit order details" />
    <EditOrderForm products={products} />
    {/* <OrderInputs
      customers={customers}
      products={products}
      type="sheet"
      className="flex-1"
     /> */}
   </CustomSheetContent>
  </Sheet>
 );
};
