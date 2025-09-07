"use client";

import CopyElement from "@/components/global/CopyElement";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { DollarSignIcon, PrinterCheckIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { statusOptions } from "../options";
import { updateOrderStatus } from "../supabase/actions/server/orders";
import { OrderRow } from "../types/orderTypes";
import { cn, formatPrice, normalizePhone } from "../utils";
import { defaultSort } from "./utils/sorts";

export const orderColumns: ColumnDef<OrderRow, unknown>[] = [
 {
  accessorKey: "id",
  header: "Order ID",
  cell: ({ row }) => {
   const id: string = row.original.id;
   if (!id || id.length <= 6) return id;
   return (
    <span>
     #{id.slice(0, 3)}...{id.slice(-3)}
    </span>
   );
  },
 },
 {
  accessorKey: "invoice",
  header: "Invoice",
 },
 {
  accessorKey: "steadfast_id",
  header: "Steadfast",
  cell: ({ row }) => {
   const steadfastId = row.original.steadfast_id;
   if (steadfastId) {
    return (
     <Link
      href={`https://steadfast.com.bd/user/consignment/${steadfastId}`}
      target="_blank"
      className={cn(badgeVariants({}), "bg-steadfast dark:text-white")}>
      SF
     </Link>
    );
   }
  },
 },
 {
  accessorKey: "printed",
  header: "Printed",
  cell: ({ row }) => {
   const printed = row.original.printed;
   if (!!printed) {
    return (
     <Badge className="bg-blue-500" variant="rounded">
      <PrinterCheckIcon className="!size-4" />
     </Badge>
    );
   }
  },
 },
 {
  accessorKey: "status",
  header: ({}) => {
   return (
    <div className="flex items-center gap-1 w-fit">
     Status (
     <InputWithLabel
      type="select"
      id="filter-status"
      className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent"
      placeholder="filter by"
      updateParam={{ paramName: "status" }}
      insiderLabel="Filter by status"
      btnSize="sm"
      options={[
       {
        label: "None",
        value: "NONE",
       },
       ...statusOptions,
      ]}
     />
     )
    </div>
   );
  },
  cell: ({ row, table }) => {
   return (
    <div>
     <InputWithLabel
      id="editOrderStatus"
      type="select"
      options={statusOptions}
      mainClass="w-[105px]"
      className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent"
      value={row.original.status}
      onSelectChange={async (val) => {
       const id = row.original.id;
       try {
        toast.loading("Updating order status...", {
         id: "update-order-status",
        });
        await updateOrderStatus(id, val as OrderRow["status"]);
        // ✅ optimistic UI update
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (table.options.meta as any)?.updateTable();
        toast.success("Order status updated successfully", {
         id: "update-order-status",
        });
       } catch (error) {
        toast.error(
         error instanceof Error ? error.message : "Failed to update",
         {
          id: "update-order-status",
         }
        );
       }
      }}
      btnSize="sm"
      optionStyle="badge"
     />
    </div>
   );
  },
 },
 {
  accessorKey: "customer.name",
  header: "Customer",
 },
 {
  accessorKey: "customer.phone",
  header: "Phone",
  cell: ({ row }) => {
   const phone = row.original.customer.phone;
   const alternativePhone = row.original.customer.alternative_phone;
   return (
    <div>
     <CopyElement copy={normalizePhone(phone)}>
      <Link
       href={`tel:${phone}`}
       className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}
       title={`Call ${phone}`}>
       {phone}
      </Link>
     </CopyElement>
     {alternativePhone && (
      <CopyElement copy={normalizePhone(phone)}>
       <Link
        href={`tel:${alternativePhone}`}
        className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}
        title={`Call ${alternativePhone}`}>
        {alternativePhone}
       </Link>
      </CopyElement>
     )}
    </div>
   );
  },
 },
 {
  accessorKey: "delivery_city",
  header: "Delivery city & Area",
  cell: ({ row }) => {
   return (
    <div>
     <span>
      {row.original.delivery_area && `${row.original.delivery_area}, `}
      {row.original.delivery_city}
     </span>
    </div>
   );
  },
 },
 {
  accessorKey: "delivery_address",
  header: "Delivery address",
 },
 {
  accessorKey: "total",
  header: ({ column }) => {
   return (
    <Button
     variant="ghost"
     className="hover:bg-accent/10 hover:text-accent"
     onClick={() => defaultSort(column)}
     sort={{
      value: column.getIsSorted(),
      iconType: "number",
     }}>
     Total
    </Button>
   );
  },
  cell: ({ row }) => {
   return (
    <span className="font-medium">{formatPrice(row.original.total)}</span>
   );
  },
 },
 {
  accessorKey: "paid",
  header: "Paid",
  cell: ({ row }) => {
   return <span className="font-medium">{formatPrice(row.original.paid)}</span>;
  },
 },
 {
  accessorKey: "paid_badge",
  header: "Paid",
  cell: ({ row }) => {
   const due = row.original.due;
   if (due <= 0) {
    return (
     <Badge variant={"rounded"} className="bg-green-600">
      <DollarSignIcon className="" />
     </Badge>
    );
   }
  },
 },
 {
  accessorKey: "due",
  header: "Due",
  cell: ({ row }) => {
   return <span className="font-medium">{formatPrice(row.original.due)}</span>;
  },
 },
 {
  accessorKey: "subtotal",
  header: "Subtotal",
  cell: ({ row }) => {
   return (
    <span className="font-medium">{formatPrice(row.original.subtotal)}</span>
   );
  },
 },
 {
  accessorKey: "delivery_charge",
  header: "Delivery charge",
  cell: ({ row }) => {
   return (
    <span className="font-medium">
     {formatPrice(row.original.delivery_charge)}
    </span>
   );
  },
 },
 {
  accessorKey: "discount",
  header: "Discount",
  cell: ({ row }) => {
   return (
    <span className="font-medium">{formatPrice(row.original.discount)}</span>
   );
  },
 },
 {
  accessorKey: "profit",
  header: "Profit",
  cell: ({ row }) => {
   return <span>{formatPrice(row.original.profit)}</span>;
  },
 },
 {
  accessorKey: "order_items",
  header: "Products",
  cell: ({ row }) => {
   const orderItems = row.original.order_items;
   return (
    <ul className="text-sm list-decimal ml-4 space-y-2">
     {orderItems.map((item, i) => (
      <li key={i}>
       <Badge variant="outline" className="max-w-full py-2">
        <span className="whitespace-normal">
         {item?.product?.name}{" "}
         {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          item.variants?.map((variant: any, index) => (
           <span key={index}>({variant?.option_name})</span>
          ))
         }{" "}
         × {item.quantity} = {formatPrice(item.total)}
        </span>
       </Badge>{" "}
      </li>
     ))}
    </ul>
   );
  },
 },
 {
  accessorKey: "created_at",
  header: ({ column }) => {
   return (
    <Button
     variant="ghost"
     className="hover:bg-accent/10 hover:text-accent"
     onClick={() => defaultSort(column)}
     sort={{
      value: column.getIsSorted(),
      iconType: "date",
     }}>
     Created At
    </Button>
   );
  },
  cell: ({ row }) => <div>{format(row.original.created_at, "PPpp")}</div>,
 },
];
