"use client";

import EditOrderForm from "@/components/pages/orders/EditOrderForm";
import NewOrderForm from "@/components/pages/orders/NewOrderForm";
import { Sheet } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { CustomersType } from "@/lib/types/customerTypes";
import { ProductsType } from "@/lib/types/productTypes";
import { CustomSheetContent, CustomSheetHeader } from "../CustomSheet";

export const NewOrderSheet = ({
 customers,
 products,
}: {
 customers: CustomersType;
 products: ProductsType;
}) => {
 const [open, setOpen] = useQueryState<boolean>("newOrderSheet", {
  defaultValue: false,
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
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

export const EditOrderSheet = ({
 products,
 customers,
}: {
 products: ProductsType;
 customers: CustomersType;
}) => {
 const [open, setOpen] = useQueryState<boolean>("editOrderSheet", {
  defaultValue: false,
  removeParam: ["id"],
 });
 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <CustomSheetContent>
    <CustomSheetHeader title="Edit order" description="Edit order details" />
    <EditOrderForm products={products} customers={customers} />
   </CustomSheetContent>
  </Sheet>
 );
};
