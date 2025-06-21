"use client";

import { deleteOrders } from "@/lib/supabase/actions/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { IdType } from "@/lib/types";
import { OrderType } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DataTable } from "../global/DataTable";
import DeleteAlertDialog from "../global/DeleteAlertDialog";
import Filters from "../global/Filters";
import H4 from "../typography/H4";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import OrderCardsWrapper from "./OrderCardsWrapper";

const OrdersContent = ({ data }: { data: OrderType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const [activeDataTab, setActiveDataTab] = useState("table");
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
   <H4>Orders</H4>
   <Tabs
    defaultValue="table"
    className="w-full"
    value={activeDataTab}
    onValueChange={setActiveDataTab}>
    <div className="flex flex-col items-center justify-between md:flex-row gap-2">
     <TabsList>
      <TabsTrigger value="table">Table</TabsTrigger>
      <TabsTrigger value="card">Card</TabsTrigger>
     </TabsList>
     <Filters
      className={cn(
       "w-full md:w-fit max-sm:grid max-sm:grid-cols-6 [&>div]:first:col-span-6",
       selectedRows.length > 0
        ? "[&>div]:nth-[2]:col-span-5"
        : "[&>div]:nth-[2]:col-span-6"
      )}
      searchPlaceholder="Search by customer details or id">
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
     </Filters>
    </div>
    <TabsContent value="table">
     <DataTable
      data={arrangedData}
      columns={orderColumns}
      setSelectedRows={setSelectedRows}
      deleteAction={async (row) => {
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
      }}
     />
    </TabsContent>
    <TabsContent value="card">
     <OrderCardsWrapper data={arrangedData} />
    </TabsContent>
   </Tabs>
  </div>
 );
};

export default OrdersContent;
