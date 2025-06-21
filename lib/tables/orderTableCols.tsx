"use client";

import InputWithLabel from "@/components/global/InputWithLabel";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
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
  header: "Status",
  cell: ({ row }) => {
   return (
    <div>
     <InputWithLabel
      id="editOrderStatus"
      type="select"
      options={statusOptions}
      mainClass="w-[105px]"
      className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent"
      value={row.getValue("status")}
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
        {product.variants?.map((variant) => (
         <Badge key={variant.name}>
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
  header: "Total",
  cell: ({ row }) => {
   const totalPrice = parseFloat(row.getValue("totalPrice"));

   return <div className="font-medium">{formatPrice(totalPrice)}</div>;
  },
 },
 {
  accessorKey: "createdAt",
  header: "Created At",
  cell: ({ row }) => (
   <div>{format(new Date(row.getValue("createdAt")), "PPpp")}</div>
  ),
 },
];
