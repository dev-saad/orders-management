"use client";

import InputWithLabel from "@/components/global/InputWithLabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import {
 ArrowDown01Icon,
 ArrowUp10Icon,
 ArrowUpDown,
 CalendarArrowDownIcon,
 CalendarArrowUpIcon,
} from "lucide-react";
import { statusOptions } from "../options";
import { updateOrder } from "../supabase/actions/orders";
import { OrderItem, OrderTableRow } from "../types/orderTypes";
import { formatPrice } from "../utils";

export const orderColumns: ColumnDef<OrderTableRow>[] = [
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
   const id: string = row.getValue("id");
   if (!id || id.length <= 6) return id;
   return (
    <span>
     #{id.slice(0, 3)}...{id.slice(-3)}
    </span>
   );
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
        label: "Default",
        value: "DEFAULT",
       },
       ...statusOptions,
      ]}
     />
     )
    </div>
   );
  },
  cell: ({ row }) => {
   return (
    <div>
     <InputWithLabel
      id="editOrderStatus"
      type="select"
      options={statusOptions}
      mainClass="w-[105px]"
      className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent"
      defaultValue={row.getValue("status")}
      setValue={async (val) => {
       await updateOrder(row.getValue("id"), {
        status: val,
       });
      }}
      btnSize="sm"
      optionStyle="badge"
     />
    </div>
   );
  },
 },
 {
  accessorKey: "customerName",
  header: "Customer",
 },
 {
  accessorKey: "phone",
  header: "Phone",
 },
 {
  accessorKey: "city",
  header: "Delivery city",
 },
 {
  accessorKey: "address",
  header: "Delivery address",
 },
 {
  accessorKey: "products",
  header: "Products",
  cell: ({ row }) => {
   const products = row.getValue("products") as OrderItem[];
   return (
    <ul className="text-sm list-disc ml-4 space-y-1">
     {products.map((product, i) => (
      <li key={i}>
       <Badge variant="outline">
        {product.name} × {product.quantity} @ {formatPrice(product.price)} ={" "}
        {formatPrice(product.quantity * product.price)}
       </Badge>{" "}
       {product.variants && "|"}{" "}
       <div className=" gap-1 inline-flex">
        {product.variants?.map((variant, index) => (
         <Badge key={index}>
          {variant.name}: {variant.value}
         </Badge>
        ))}
       </div>
      </li>
     ))}
    </ul>
   );
  },
 },
 {
  accessorKey: "totalPrice",
  header: ({ column }) => {
   return (
    <Button
     variant="ghost"
     className="hover:bg-accent/10 hover:text-accent"
     onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
     Total
     {column.getIsSorted() === "asc" ? (
      <ArrowDown01Icon />
     ) : column.getIsSorted() === "desc" ? (
      <ArrowUp10Icon />
     ) : (
      <ArrowUpDown />
     )}
    </Button>
   );
  },
  cell: ({ row }) => {
   const totalPrice = parseFloat(row.getValue("totalPrice"));

   return <div className="font-medium">{formatPrice(totalPrice)}</div>;
  },
 },
 {
  accessorKey: "createdAt",
  header: ({ column }) => {
   return (
    <Button
     variant="ghost"
     className="hover:bg-accent/10 hover:text-accent"
     onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
     Created At
     {column.getIsSorted() === "asc" ? (
      <CalendarArrowDownIcon />
     ) : column.getIsSorted() === "desc" ? (
      <CalendarArrowUpIcon />
     ) : (
      <ArrowUpDown />
     )}
    </Button>
   );
  },
  cell: ({ row }) => <div>{format(row.getValue("createdAt"), "PPpp")}</div>,
 },
];
