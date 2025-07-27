"use client";

import EditOrderForm from "@/components/pages/orders/EditOrderForm";
import NewOrderForm from "@/components/pages/orders/NewOrderForm";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { CustomerType } from "@/lib/types/customerTypes";
import { ProductType } from "@/lib/types/productTypes";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewOrderSheet = ({
 customers,
 products,
}: {
 customers: CustomerType[];
 products: ProductType[];
}) => {
 const [open, setOpen] = useQueryState("newOrderSheet", {
  defaultValue: false,
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <SheetTrigger className="sr-only">New order</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader
     title="Add new order"
     description="Create a new order here. Click submit to add order to the order list or
      click cancel if you don't want to add the order"
    />
    <NewOrderForm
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
 const [open, setOpen] = useQueryState<boolean>("editOrderSheet");
 const removeParam = useRemoveParam();
 return (
  <Sheet
   open={open}
   onOpenChange={(isOpen) => {
    if (open) {
     setOpen(true);
    }
    if (!isOpen) {
     removeParam(["id", "editOrderSheet"]);
    }
   }}>
   <SheetTrigger className="sr-only">Edit order</SheetTrigger>
   <CustomSheetContent>
    <CustomSheetHeader title="Edit order" description="Edit order details" />
    <EditOrderForm products={products} />
   </CustomSheetContent>
  </Sheet>
 );
};
