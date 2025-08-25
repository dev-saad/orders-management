"use client";

import InputWithLabel from "@/components/global/InputWithLabel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import Link from "next/link";
import { toast } from "sonner";
import { statusOptions } from "../options";
import { updateOrderStatus } from "../supabase/actions/server/orders";
import { OrderRow } from "../types/orderTypes";
import { cn, formatPrice } from "../utils";
import { defaultSort } from "./utils/sorts";

export const orderColumns: ColumnDef<OrderRow, unknown>[] = [
 {
  id: "select",
  header: ({ table }) => (
   <Checkbox
    checked={
     table.getIsAllPageRowsSelected() ||
     (table.getIsSomePageRowsSelected() && "indeterminate")
    }
    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
    aria-label="Select all"
    className="dark:border-accent data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground dark:data-[state=checked]:bg-accent data-[state=checked]:border-accent"
   />
  ),
  cell: ({ row }) => (
   <Checkbox
    checked={row.getIsSelected()}
    onCheckedChange={(value) => {
     row.toggleSelected(!!value);
    }}
    aria-label="Select row"
   />
  ),
  enableSorting: false,
  enableHiding: false,
 },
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
   const phone: OrderRow["customer"]["phone"] = row.original.customer.phone;
   return (
    <Link
     href={`tel:${phone}`}
     className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}
     title={`Call ${phone}`}>
     {phone}
    </Link>
   );
  },
 },
 {
  accessorKey: "delivery_city",
  header: "Delivery city",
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
