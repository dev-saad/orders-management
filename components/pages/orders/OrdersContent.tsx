"use client";

import CustomPagination from "@/components/global/CustomPagination";
import { useBuildHref } from "@/hooks/useBuildHref";
import { handlePrint } from "@/lib/actions/global";
import { orderSheetParam } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { createSteadfastOrder } from "@/lib/server/steadfast";
import {
 deleteOrders,
 updateBulkOrderStatus,
 updateOrderSteadfastId,
} from "@/lib/supabase/actions/server/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { OrderRow, OrdersType } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";
import { Row } from "@tanstack/react-table";
import { Grid2X2PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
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
 const buildHref = useBuildHref();

 const [selectedRows, setSelectedRows] = useState<string[]>([]);
 const [toBeDeleteOrders, setToBeDeleteOrders] = useState<string[]>([]);
 const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

 // For Steadfast confirm step
 const [steadfastOrders, setSteadfastOrders] = useState<
  Row<OrderRow>[] | boolean
 >();
 const iframeRef = useRef<HTMLIFrameElement>(null);

 /** ---------- Helpers ---------- */

 const refresh = useCallback(() => {
  // keep your refresh style
  router.refresh();
 }, [router]);

 const changeOrderStatus = useCallback(
  async (rowIds: string[], status: Status) => {
   if (!rowIds.length) return;
   const id = "order-status";
   toast.loading(
    `Updating ${rowIds.length > 1 ? "orders" : "order"} status to ${status}`,
    { id }
   );
   try {
    await updateBulkOrderStatus(rowIds, status);
    toast.success(
     `${rowIds.length > 1 ? "Orders" : "Order"} status updated to ${status}`,
     { id }
    );
   } catch (error) {
    toast.error(
     error instanceof Error ? error.message : "Failed to update status",
     {
      id,
     }
    );
   } finally {
    refresh();
   }
  },
  [refresh]
 );

 const confirmDeleteSelected = useCallback(async () => {
  const ids = toBeDeleteOrders;
  if (!ids.length) return;

  const id = "delete-order";
  toast.loading(`Deleting the ${ids.length > 1 ? "Orders" : "Order"}`, { id });

  try {
   await deleteOrders(ids);
   toast.success(
    `${ids.length > 1 ? "Orders" : "Order"} deleted successfully`,
    { id }
   );
  } catch (error) {
   toast.error(error instanceof Error ? error.message : "Failed to delete", {
    id,
   });
  } finally {
   setToBeDeleteOrders([]);
   setOpenDeleteDialog(false);
   refresh();
  }
 }, [refresh, toBeDeleteOrders]);

 // Build Steadfast payload from table rows
 const buildSteadfastPayload = (rows: Row<OrderRow>[]) =>
  rows.map((row) => ({
   sourceRow: row,
   invoice: row.original.invoice ?? "",
   recipient_name: row.original.customer.name,
   recipient_phone: row.original.customer.phone,
   recipient_address: `${row.original.delivery_address}${
    row.original.delivery_area ? `, ${row.original.delivery_area}` : ""
   }, ${row.original.delivery_city}`,
   cod_amount: row.original.due,
   item_description: row.original.order_items.map(
    (item) =>
     `${item.product.name}
       ${
        /* @ts-expect-error It's just have the option_name check the database */
        item.variants?.map((variant) => ` (${variant?.option_name ?? ""})`) ??
        ""
       } * ${item.quantity}`
   ),
   hasSteadfastId: !!row.original.steadfast_id,
  }));

 const sendToSteadfast = useCallback(
  async (rows: Row<OrderRow>[]) => {
   const id = "steadfast";
   if (!rows.length) return;

   const payload = buildSteadfastPayload(rows);
   const alreadyIn = payload.filter((p) => p.hasSteadfastId);
   const toCreate = payload.filter((p) => !p.hasSteadfastId);

   if (alreadyIn.length) {
    toast.info(
     `${alreadyIn.length} ${
      alreadyIn.length > 1 ? "orders are" : "order is"
     } already in Steadfast`
    );
   }
   if (!toCreate.length) return;

   toast.loading("Sending order(s) to Steadfast", { id });

   try {
    const results = await Promise.allSettled(
     toCreate.map(async (p) => {
      const entry = await createSteadfastOrder({
       invoice: p.invoice,
       recipient_name: p.recipient_name,
       recipient_phone: p.recipient_phone,
       recipient_address: p.recipient_address,
       cod_amount: p.cod_amount,
       item_description: String(p.item_description),
      });

      const consignmentId = entry?.consignment?.consignment_id;
      if (consignmentId) {
       await updateOrderSteadfastId(
        p.sourceRow.original.id,
        Number(consignmentId)
       );
      }
      return { invoice: p.invoice, ok: !!consignmentId };
     })
    );

    const okCount = results.filter(
     (r) => r.status === "fulfilled" && (r.value as { ok: boolean }).ok
    ).length;
    const failCount = results.length - okCount;
    console.log(failCount);
    if (okCount) {
     toast.success(
      `${okCount} ${okCount > 1 ? "orders" : "order"} sent to Steadfast`,
      { id }
     );
    }
    if (failCount) {
     toast.error(
      `${failCount} ${failCount > 1 ? "orders" : "order"} failed to send`,
      { id }
     );
    }
   } catch (error) {
    toast.error(
     error instanceof Error ? error.message : "Failed to send to Steadfast",
     {
      id,
     }
    );
   } finally {
    refresh();
   }
  },
  [refresh]
 );

 /** ---------- Derived values ---------- */

 const hasSelected = selectedRows.length > 0;

 /** ---------- Render ---------- */
 return (
  <div>
   {/* Hidden iframe for print */}
   <iframe
    ref={iframeRef}
    aria-hidden="true"
    className="hidden absolute top-0 h-0 w-0"
   />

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
      <Grid2X2PlusIcon />
      New order
     </Link>
    </div>
   </DataTableHeader>

   {/* Steadfast confirm */}
   <DeleteAlertDialog
    title="Are you sure about it?"
    subtitle="Once it got entry you won't be able make any change from here. You have make changes from Steadfast website/app"
    noBtn
    customOpen={!!steadfastOrders}
    setCustomOpen={setSteadfastOrders}
    alertBtn="steadfast"
    onClick={() => {
     if (Array.isArray(steadfastOrders)) {
      // fire and let the helper handle toasts + refresh
      void sendToSteadfast(steadfastOrders);
     }
    }}
   />

   {/* Delete confirm */}
   <DeleteAlertDialog
    title="Are you sure?"
    subtitle="Once you delete it you won't be able to recover the order"
    noBtn
    customOpen={openDeleteDialog}
    setCustomOpen={setOpenDeleteDialog}
    onClick={confirmDeleteSelected}
   />

   <DataTable<OrderRow, unknown>
    data={data}
    columns={orderColumns}
    setSelectedRows={setSelectedRows}
    variant="cards"
    visibleCardCols={8}
    cardHeaderAccessor="invoice"
    badges={["steadfast_id"]}
    hiddenColumns={["invoice", "steadfast_id"]}
    contextMenuItems={[
     {
      header: "Actions",
      name: "View",
      href: {
       link: (row) =>
        buildHref(orderSheetParam, "true") + `&id=${row.getValue("id")}`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
      hidden: hasSelected && selectedRows.length > 1,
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
      hidden: hasSelected && selectedRows.length > 1,
     },
     {
      name: "Change Status",
      subItems: [
       {
        name: "Processing",
        action: async ({ rowIds }: { rowIds: string[] }) =>
         changeOrderStatus(rowIds, Status.Processing),
       },
       {
        name: "Delivered",
        action: async ({ rowIds }: { rowIds: string[] }) =>
         changeOrderStatus(rowIds, Status.Delivered),
       },
       {
        name: "Canceled",
        action: async ({ rowIds }: { rowIds: string[] }) =>
         changeOrderStatus(rowIds, Status.Canceled),
       },
       {
        name: "Returned",
        action: async ({ rowIds }: { rowIds: string[] }) =>
         changeOrderStatus(rowIds, Status.Returned),
       },
      ],
     },
     {
      name: "Delete",
      variant: "destructive",
      action: async ({ rowIds }: { rowIds: string[] }) => {
       setToBeDeleteOrders(rowIds);
       setOpenDeleteDialog(true);
      },
     },
     {
      header: "Invoice",
      name: "View",
      href: {
       link: (row) => `orders/${row.original.id}/invoice`,
      },
      hidden: hasSelected && selectedRows.length > 1,
     },
     {
      name: "Print",
      action: ({ rowIds }: { rowIds: string[] }) => {
       handlePrint(rowIds, iframeRef);
      },
     },
     {
      header: "Steadfast",
      name: "Send",
      action: ({ rows }: { rows: Row<OrderRow>[] }) => {
       setSteadfastOrders(rows);
      },
     },
    ]}
   />

   <CustomPagination totalPages={totalPages} />
  </div>
 );
};

export default OrdersContent;
