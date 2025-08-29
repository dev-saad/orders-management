"use client";

import { City } from "@/app/api/cities/route";
import FormSkeleton from "@/components/global/Skeletons/FormSkeleton";
import OrderForm from "@/components/pages/orders/OrderForm";
import { Sheet } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { orderSheetParam } from "@/lib/config";
import { getOrderById } from "@/lib/supabase/actions/server/orders";
import { CustomersType } from "@/lib/types/customerTypes";
import { OrderRow } from "@/lib/types/orderTypes";
import { ProductsType } from "@/lib/types/productTypes";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
 CustomSheetContent,
 CustomSheetHeader,
} from "../../global/CustomSheet";
import OrderReadOnly from "./OrderReadOnly";

const OrderSheet = ({
 customers,
 products,
 cities,
}: {
 customers: CustomersType;
 products: ProductsType;
 cities: City[];
}) => {
 const [open, setOpen] = useQueryState<boolean>(orderSheetParam, {
  defaultValue: false,
  removeParam: ["id", "edit"],
 });
 const searchParams = useSearchParams();
 const orderSheet = searchParams.get(orderSheetParam) === "true";
 const id = searchParams.get("id") || "";
 const edit = searchParams.get("edit") === "true";
 const [order, setOrder] = useState<OrderRow>();
 const [loading, setLoading] = useState(false);

 useEffect(() => {
  if (!!orderSheet && !!id) {
   (async () => {
    setLoading(true);
    try {
     const response = await getOrderById(id);
     setOrder(response);
    } catch (error) {
     setOpen(false);
     toast.error(
      error instanceof Error ? error.message : "Failed to fetch order data"
     );
    } finally {
     setLoading(false);
    }
   })();
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open]);

 const commonFormProps = {
  customers,
  products,
  type: "sheet" as const,
  className: "flex-1",
  cities,
 };

 const canEditLoaded = Boolean(id && edit && order && order.id === id);

 // Show the form if: (create mode) OR (edit mode and done loading with a valid order)
 const showForm =
  orderSheet && ((!id && !edit) || (id && !loading && canEditLoaded));

 // Final props (add id/order only for the loaded edit case)
 const formProps = canEditLoaded
  ? { ...commonFormProps, id, order }
  : commonFormProps;

 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <CustomSheetContent>
    <CustomSheetHeader
     title={
      id && edit
       ? "Edit order"
       : id && !edit
       ? "Order details"
       : "Add new order"
     }
    />
    {/* <NewOrderForm
     customers={customers}
     products={products}
     type="sheet"
     className="flex-1"
    /> */}

    <Suspense>
     {orderSheet &&
      (showForm ? (
       <OrderForm {...formProps} />
      ) : id ? (
       loading ? (
        <FormSkeleton />
       ) : !!order ? (
        <OrderReadOnly order={order} />
       ) : (
        "No order found"
       )
      ) : null)}
    </Suspense>
   </CustomSheetContent>
  </Sheet>
 );
};

export default OrderSheet;

// export const EditOrderSheet = ({
//  products,
//  customers,
// }: {
//  products: ProductsType;
//  customers: CustomersType;
// }) => {
//  const [open, setOpen] = useQueryState<boolean>("editOrderSheet", {
//   defaultValue: false,
//   removeParam: ["id"],
//  });
//  return (
//   <Sheet open={open} onOpenChange={setOpen}>
//    <CustomSheetContent>
//     <CustomSheetHeader title="Edit order" description="Edit order details" />
//     <EditOrderForm products={products} customers={customers} />
//    </CustomSheetContent>
//   </Sheet>
//  );
// };
