"use client";

import CustomPagination from "@/components/global/CustomPagination";
import { useBuildHref } from "@/hooks/useBuildHref";
import { orderSheetParam } from "@/lib/config";
import { deleteOrders } from "@/lib/supabase/actions/server/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { OrderRow, OrdersType } from "@/lib/types/orderTypes";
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

const OrdersContent = ({
 data,
 totalPages,
}: {
 data: OrdersType;
 totalPages: number;
}) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<string[]>([]);
 const buildHref = useBuildHref();

 return (
  <div>
   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by customer details or id"
    />
    <div className="flex items-center gap-2 ml-auto">
     <Link
      href={buildHref(orderSheetParam, "true")}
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
   <DataTable<OrderRow, unknown>
    data={data}
    columns={orderColumns}
    setSelectedRows={setSelectedRows}
    variant="cards"
    visibleCardCols={8}
    cardHeaderAccessor="invoice"
    hiddenColumns={["invoice"]}
    contextMenuItems={[
     {
      name: "View",
      href: {
       link: (row) =>
        buildHref(orderSheetParam, "true") + `&id=${row.getValue("id")}`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
     },
     {
      name: "Edit",
      href: {
       link: (row) =>
        buildHref(orderSheetParam, "true") +
        `&id=${row.getValue("id")}&edit=true`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
     },
     {
      name: "invoice",
      href: {
       link: (row) => `orders/${row.original.id}/invoice`,
      },
     },
     {
      name: "Delete",
      variant: "destructive",
      action: async (row) => {
       if (row.id !== undefined) {
        toast.loading(
         `Deleting the order of customer "${row.original.customer.name}"`,
         { id: "delete-customer" }
        );
        await deleteOrders([row.getValue("id")]).catch((error) => {
         toast.error(error instanceof Error && error.message, {
          id: "delete-customer",
         });
        });
        router.refresh();
        toast.success(
         `Order of customer "${row.original.customer.name}" deleted successfully`,
         { id: "delete-customer" }
        );
       }
      },
     },
    ]}
   />
   <CustomPagination totalPages={totalPages} />
  </div>
 );
};

export default OrdersContent;
