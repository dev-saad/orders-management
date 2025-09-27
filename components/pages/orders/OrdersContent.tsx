"use client";

import CustomPagination from "@/components/global/CustomPagination";
import { useBuildHref } from "@/hooks/useBuildHref";
import { createSteadfastOrder } from "@/lib/api/server/steadfast";
import { orderSheetParam } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import {
 deleteOrders,
 getBulkOrdersById,
 updateBulkOrderStatus,
 updateOrderSteadfastId,
 updatePaid,
 updatePrintedBulk,
} from "@/lib/supabase/actions/server/orders";
import { orderColumns } from "@/lib/tables/orderTableCols";
import { OrderRow, OrdersType } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";

import LoadingOverlay from "@/components/global/LoadingOverlay";
import { downloadPDF } from "@/hooks/pdf-download";
import { sharePdf } from "@/hooks/share-pdf";
import { useIsMobile } from "@/hooks/use-mobile";
import { Row } from "@tanstack/react-table";
import {
 DownloadIcon,
 EditIcon,
 EyeIcon,
 Grid2X2PlusIcon,
 Printer,
 Share2Icon,
 Trash2Icon,
 WalletIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";
import CustomAlertDialog from "../../global/CustomAlertDialog";
import { DataTable, DataTableHeader } from "../../global/DataTable";
import Filters from "../../global/Filters";
import { buttonVariants } from "../../ui/button";
import InvoiceDocument from "./invoice/InvoiceDocument";

const OrdersContent = ({
 data,
 totalPages,
 totalItems,
}: {
 data: OrdersType;
 totalPages: number;
 totalItems: number;
}) => {
 const router = useRouter();
 const buildHref = useBuildHref();
 const isMobile = useIsMobile();
 const [selectedRows, setSelectedRows] = useState<string[]>([]);
 const [isPrinting, setIsPrinting] = useState(false);
 const [selectedOrderRows, setSelectedOrderRows] = useState<
  OrdersType | Row<OrderRow>[] | boolean
 >();
 const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
 const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
 const [openSteadfastDialog, setOpenSteadfastDialog] = useState(false);

 // NEW: Ask user to confirm marking printed after print dialog closes
 const [confirmPrintedOpen, setConfirmPrintedOpen] = useState(false);

 // IMPORTANT: do NOT hide with display:none. Keep it in the DOM but off-screen.
 const ordersRef = useRef<HTMLDivElement>(null);

 const ordersCount = useMemo(
  () => (Array.isArray(selectedOrderRows) ? selectedOrderRows.length : 0),
  [selectedOrderRows]
 );

 const reactToPrint = useReactToPrint({
  contentRef: ordersRef,
  documentTitle: ordersCount ? `Invoices-${ordersCount}` : "Invoice",
  onAfterPrint: () => {
   // Show a simple confirmation step. If the user cancelled, they'll click "No/Close".
   setConfirmPrintedOpen(true);
   setIsPrinting(false);
  },
 });
 const reactToPDF = useReactToPrint({
  contentRef: ordersRef,
  documentTitle: ordersCount ? `Invoices-${ordersCount}` : "Invoice",
  print: async (printIframe) => {
   await downloadPDF(printIframe, {
    filename: ordersCount ? `Invoices-${ordersCount}.pdf` : "Invoice.pdf",
    rootSelector: "#invoice-root",
    pageSelector: "section",
    format: "a4",
    orientation: "portrait",
    marginMm: 3, // ← align with your @page rule
    overlapPx: 7,
    // (fit defaults to "width" in my helper, which is what you want)
   });
  },
  onAfterPrint: () => {
   setIsPrinting(false);
  },
 });
 const reactToShare = useReactToPrint({
  contentRef: ordersRef,
  documentTitle: ordersCount ? `Invoices-${ordersCount}` : "Invoice",
  print: async (printIframe: HTMLIFrameElement) => {
   await sharePdf(printIframe, {
    filename: ordersCount ? `Invoices-${ordersCount}.pdf` : "Invoice.pdf",
    shareTitle: "Invoices",
    shareText: "Sharing invoice(s)",
    // keep these aligned with your print CSS:
    rootSelector: "#invoice-root",
    pageSelector: "section",
    format: "a4",
    orientation: "portrait",
    marginMm: 3,
    overlapPx: 7,
   });
  },
  onAfterPrint: () => {
   setIsPrinting(false);
  },
 });

 /** ---------- Helpers ---------- */

 const refresh = useCallback(() => {
  router.refresh();
 }, [router]);

 const handleFetchOrders = async (rowIds: string[]) => {
  // 1. Fetch data
  try {
   await getBulkOrdersById(
    rowIds,
    "invoice,delivery_address,delivery_city,delivery_area,status,total,subtotal,created_at,delivery_charge,discount,updated_at,paid,due,steadfast_id,printed,note,customer:customers!inner(name, phone, alternative_phone), order_items (id,quantity,product:product_id (name, selling_price),variants,selling_price), user:profiles!orders_user_id_fkey(first_name, last_name)"
   ).then((res) => {
    setSelectedOrderRows(res);
    setSelectedOrderIds(rowIds);
   });

   console.log(selectedOrderRows);
   // 3. Wait for DOM to update, then print
  } catch (err) {
   toast.error(err instanceof Error ? err.message : "Failed to fetch");
  }
 };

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
     { id }
    );
   } finally {
    refresh();
   }
  },
  [refresh]
 );

 const confirmDeleteSelected = useCallback(async () => {
  const ids = selectedOrderIds;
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
   setSelectedOrderIds([]);
   setOpenDeleteDialog(false);
   refresh();
  }
 }, [refresh, selectedOrderIds]);

 // Build Steadfast payload from table rows
 const buildSteadfastPayload = (rows: Row<OrderRow>[]) =>
  rows.map((row) => ({
   sourceRow: row,
   invoice: row.original.invoice ?? "",
   recipient_name: row.original.customer.name,
   recipient_phone: row.original.customer.phone,
   alternative_phone: row.original.customer.alternative_phone ?? "",
   note: row.original.note ?? "",
   recipient_address: `${row.original.delivery_address}${
    row.original.delivery_area ? `, ${row.original.delivery_area}` : ""
   }, ${row.original.delivery_city}`,
   cod_amount: row.original.due,
   //  item_description: row.original.order_items.map((item) =>
   //   clampText(
   //    `${item.product.name}${
   //     // @ts-expect-error DB has option_name on variants
   //     item.variants?.map((variant) => ` (${variant?.option_name ?? ""})`) ?? ""
   //    } x ${item.quantity}`
   //   )
   //  ),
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
       alternative_phone: p.alternative_phone,
       note: p.note,
       recipient_address: p.recipient_address,
       cod_amount: p.cod_amount,
      });

      const consignmentId = entry?.consignment?.consignment_id;
      if (consignmentId) {
       await updateOrderSteadfastId(p.sourceRow.id, Number(consignmentId));
      }
      return { invoice: p.invoice, ok: !!consignmentId };
     })
    );

    const okCount = results.filter(
     (r) => r.status === "fulfilled" && (r.value as { ok: boolean }).ok
    ).length;
    const failCount = results.length - okCount;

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
     { id }
    );
   } finally {
    refresh();
   }
  },
  [refresh]
 );
 /** ---------- Mark printed (confirmed) ---------- */
 const markSelectedAsPrinted = useCallback(async () => {
  if (!Array.isArray(selectedOrderRows) || selectedOrderRows.length === 0) {
   setConfirmPrintedOpen(false);
   return;
  }
  const selectedOrderRowsId = selectedOrderRows.map((row) => row.id);

  const id = "print-count";
  toast.loading("Updating print status…", { id });
  try {
   await updatePrintedBulk(selectedOrderRowsId, true);
   toast.success("Print count status", { id });
   setSelectedOrderRows([]);
  } catch (error) {
   toast.error(
    error instanceof Error ? error.message : "Failed to update print status",
    { id }
   );
  } finally {
   setConfirmPrintedOpen(false);
   refresh();
  }
 }, [refresh, selectedOrderRows]);

 /** ---------- Derived values ---------- */

 const hasSelected = selectedRows.length > 0;

 /** ---------- Render ---------- */
 console.log("print", selectedOrderRows, isPrinting);

 return (
  <Suspense>
   {/* ✅ Do NOT use className="hidden" here */}
   <div
    className="w-0 h-0 opacity-0 fixed top-0 left-0 pointer-events-none"
    aria-hidden="true">
    <div ref={ordersRef} className="print" id="invoice-root">
     {Array.isArray(selectedOrderRows) &&
      selectedOrderRows.length > 0 &&
      selectedOrderRows.map((row) => (
       <section key={row.id} className="break-after-page last:break-after-auto">
        {isPrinting && <InvoiceDocument order={row as OrderRow} pdf />}
       </section>
      ))}
    </div>
   </div>

   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by customer details or id"
     filters={{
      date: true,
      groups: [
       {
        kind: "select",
        name: "status",
        label: "Status",
        options: [
         {
          label: "All",
          value: "all",
         },
         ...statusOptions,
        ],
       },
      ],
     }}
    />
    <div className="flex items-center gap-2 ml-auto">
     <Link
      href={buildHref(orderSheetParam, "true")}
      shallow
      prefetch
      className={cn(buttonVariants({ size: isMobile ? "icon" : "default" }))}>
      <Grid2X2PlusIcon />
      <span className="hidden sm:block">New order</span>
     </Link>
    </div>
   </DataTableHeader>

   {/* Steadfast confirm */}
   <CustomAlertDialog
    title="Are you sure about it?"
    subtitle="Once it got entry you won't be able make any change from here. You have make changes from Steadfast website/app"
    noBtn
    customOpen={!!openSteadfastDialog}
    setCustomOpen={setOpenSteadfastDialog}
    alertBtn={{
     name: "Send",
     Img: "/steadfast-logo.png",
     className: "bg-steadfast dark:text-white",
    }}
    onClick={() => {
     if (Array.isArray(selectedOrderRows)) {
      void sendToSteadfast(selectedOrderRows as Row<OrderRow>[]);
     }
    }}
    onCancel={() => setSelectedOrderRows([])}
   />

   {/* Delete confirm */}
   <CustomAlertDialog
    title="Are you sure?"
    subtitle="Once you delete it you won't be able to recover the order"
    noBtn
    customOpen={openDeleteDialog}
    setCustomOpen={setOpenDeleteDialog}
    onClick={confirmDeleteSelected}
   />

   {/* Printed confirm */}
   <CustomAlertDialog
    title="Mark as printed?"
    subtitle="Did the invoice(s) actually print?"
    noBtn
    alertBtn={{ name: "Yes" }}
    cancelBtn={{ name: "No" }}
    customOpen={confirmPrintedOpen}
    setCustomOpen={setConfirmPrintedOpen}
    onClick={markSelectedAsPrinted}
    onCancel={() => setSelectedOrderRows([])}
   />

   <LoadingOverlay name="filter" activeClass="max-h-[90dvh] overflow-hidden">
    <DataTable<OrderRow, unknown>
     data={data}
     columns={orderColumns}
     setSelectedRows={setSelectedRows}
     variant="cards"
     visibleCardCols={9}
     cardHeaderAccessor="invoice"
     badges={["steadfast_id", "printed", "paid_badge"]}
     headerActions={["view-order", "edit-order"]}
     hiddenColumns={["invoice", "steadfast_id", "printed", "paid_badge"]}
     contextMenuItems={[
      {
       header: "Actions",
       name: "View",
       id: "view-order",
       Icon: EyeIcon,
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
       id: "edit-order",
       Icon: EditIcon,
       href: {
        link: (row) =>
         buildHref(orderSheetParam, "true") +
         `&id=${row.getValue("id")}&edit=true`,
        shallow: true,
        prefetch: true,
        replace: true,
        scroll: false,
       },
       hidden: hasSelected && selectedRows.length > 1,
      },
      {
       name: "Change Status",
       subItems: [
        {
         name: "Processing",
         action: async ({ rowIds }) =>
          changeOrderStatus(rowIds, Status.Processing),
        },
        {
         name: "Delivered",
         action: async ({ rowIds }) =>
          changeOrderStatus(rowIds, Status.Delivered),
        },
        {
         name: "Canceled",
         action: async ({ rowIds }) =>
          changeOrderStatus(rowIds, Status.Canceled),
        },
        {
         name: "Returned",
         action: async ({ rowIds }) =>
          changeOrderStatus(rowIds, Status.Returned),
        },
       ],
      },
      {
       name: "Mark as paid",
       Icon: WalletIcon,
       action: async ({ rows }) => {
        if (!!rows) {
         toast.loading("Marking order as paid...", { id: "update-order-paid" });
         try {
          await Promise.all(
           rows.map((row) => {
            const due = row.original.due;
            if (due > 0) {
             updatePaid(row.original.id, row.original.paid + due);
            }
           })
          );
          toast.success("Order marked as paid", { id: "update-order-paid" });
         } catch (error) {
          toast.error(
           error instanceof Error ? error.message : "Failed to update",
           { id: "update-order-paid" }
          );
         }
        }
       },
      },
      {
       name: "Delete",
       Icon: Trash2Icon,
       variant: "destructive",
       action: async ({ rowIds }) => {
        setSelectedOrderIds(rowIds);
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
       Icon: Printer,
       action: async ({ rowIds }) => {
        setIsPrinting(true);
        await handleFetchOrders(rowIds);
        setTimeout(() => {
         reactToPrint?.();
        }, 0);
       },
      },
      {
       name: "Save as PDF",
       Icon: DownloadIcon,
       action: async ({ rowIds }) => {
        setIsPrinting(true);
        await handleFetchOrders(rowIds);
        setTimeout(() => reactToPDF?.(), 0);
       },
      },
      {
       name: "Share PDF",
       Icon: Share2Icon, // or a Share icon
       action: async ({ rowIds }) => {
        setIsPrinting(true);
        await handleFetchOrders(rowIds);
        setTimeout(() => reactToShare?.(), 0); // ensure DOM updates first
       },
      },
      {
       header: "Steadfast",
       name: "Send",
       action: ({ rows }) => {
        setSelectedOrderRows(rows);
        setOpenSteadfastDialog(true);
       },
      },
     ]}
    />
   </LoadingOverlay>

   <CustomPagination totalPages={totalPages} totalItems={totalItems} />
  </Suspense>
 );
};

export default OrdersContent;
