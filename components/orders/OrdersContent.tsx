"use client";

import { deleteOrders } from "@/lib/supabase/actions/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { IdType } from "@/lib/types";
import { OrderType } from "@/lib/types/orderTypes";
import { useGlobalStore } from "@/store/globalStore";
import { PlusCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DataTable, DataTableHeader } from "../global/DataTable";
import DeleteAlertDialog from "../global/DeleteAlertDialog";
import Filters from "../global/Filters";
import { Button } from "../ui/button";

const OrdersContent = ({ data }: { data: OrderType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const [activeDataTab, setActiveDataTab] = useState("table");
 const setIsNewOrderSheetOpen = useGlobalStore(
  (state) => state.setIsNewOrderSheetOpen
 );
 const setIsEditOrderSheetOpen = useGlobalStore(
  (state) => state.setIsEditOrderSheetOpen
 );
 const setEditOrderId = useGlobalStore((state) => state.setEditOrderId);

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
 useEffect(() => {
  setActiveDataTab(localStorage.getItem("orders-active-tab") || "table");
 }, []);

 useEffect(() => {
  localStorage.setItem("orders-active-tab", activeDataTab);
 }, [activeDataTab]);

 return (
  <div className="flex flex-col items-center">
   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by customer details or id"
    />
    <div className="flex items-center gap-2 ml-auto">
     <Button onClick={() => setIsNewOrderSheetOpen(true)}>
      New order
      <PlusCircleIcon />
     </Button>
     {selectedRows.length > 0 && (
      <DeleteAlertDialog
       title="Are absolutely sure?"
       subtitle="This action cannot be undone. This will permanently delete the selected orders."
       onClick={async () => {
        toast.loading("Deleting selected orders", { id: "delete-orders" });
        try {
         await deleteOrders(selectedRows);
         toast.success("Orders deleted successfully");
        } catch (error) {
         toast.error(error instanceof Error && error.message);
        } finally {
         router.refresh();
         toast.dismiss("delete-orders");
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
      action: (row) => {
       setEditOrderId!(row.getValue("id"));
       setIsEditOrderSheetOpen(true);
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
         toast.error(error instanceof Error && error.message);
        });
        router.refresh();
        toast.dismiss("delete-customer");
        toast.success(
         `Order of customer "${row.getValue(
          "customerName"
         )}" deleted successfully`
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
