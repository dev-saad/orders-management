"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { deleteOrders } from "@/lib/supabase/actions/server/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { IdType } from "@/lib/types";
import { OrderType } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";
import { PlusCircleIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable, DataTableHeader } from "../../global/DataTable";
import DeleteAlertDialog from "../../global/DeleteAlertDialog";
import Filters from "../../global/Filters";
import { buttonVariants } from "../../ui/button";

const OrdersContent = ({ data }: { data: OrderType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const buildHref = useBuildHref();

 const arrangedData = data.map((order) => {
  const products = order.order_items.map((item) => ({
   name: item.product?.name,
   quantity: item?.quantity,
   price: item.product?.selling_price,
   variants: item.variants,
  }));
  const totalPrice = products.reduce((acc, p) => acc + p.quantity * p.price, 0);

  return {
   id: order?.id,
   status: order?.status,
   customerName: order.customer?.name,
   phone: String(order.customer?.phone),
   city: order.delivery_city,
   address: order.delivery_address,
   products,
   totalPrice,
   createdAt: order?.created_at,
  };
 });

 return (
  <div>
   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by customer details or id"
    />
    <div className="flex items-center gap-2 ml-auto">
     <Link
      href={buildHref("newOrderSheet", "true")}
      shallow
      prefetch
      className={cn(buttonVariants({}))}>
      <PlusCircleIcon />
      New order
     </Link>
     {selectedRows.length > 0 && (
      <DeleteAlertDialog
       title="Are absolutely sure?"
       subtitle="This action cannot be undone. This will permanently delete the selected orders."
       onClick={async () => {
        toast.loading("Deleting selected orders", { id: "delete-orders" });
        try {
         await deleteOrders(selectedRows);
         toast.success("Orders deleted successfully", { id: "delete-orders" });
         setSelectedRows([]);
        } catch (error) {
         toast.error(error instanceof Error && error.message, {
          id: "delete-orders",
         });
        } finally {
         router.refresh();
        }
       }}
      />
     )}
    </div>
   </DataTableHeader>
   <DataTable
    data={arrangedData}
    columns={orderColumns}
    setSelectedRows={setSelectedRows}
    contextMenuItems={[
     {
      name: "Edit",
      href: {
       link: (row) =>
        buildHref("editOrderSheet", "true") + `&id=${row.getValue("id")}`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
     },
     {
      name: "Delete",
      variant: "destructive",
      action: async (row) => {
       if (row.id !== undefined) {
        toast.loading(
         `Deleting the order of customer "${row.getValue("customerName")}"`,
         { id: "delete-customer" }
        );
        await deleteOrders([row.getValue("id")]).catch((error) => {
         toast.error(error instanceof Error && error.message, {
          id: "delete-customer",
         });
        });
        router.refresh();
        toast.success(
         `Order of customer "${row.getValue(
          "customerName"
         )}" deleted successfully`,
         { id: "delete-customer" }
        );
       }
      },
     },
    ]}
   />
  </div>
 );
};

export default OrdersContent;
