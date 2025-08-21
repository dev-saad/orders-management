"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Dot } from "lucide-react";
import { ProductRow } from "../types/productTypes";
import { formatPrice } from "../utils";
import { defaultSort } from "./utils/sorts";

export const productColumns: ColumnDef<ProductRow, unknown>[] = [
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
  header: "Product ID",
  cell: ({ row }) => {
   const id: string = row.original.id;
   if (!id || id.length <= 6) return id;
   return (
    <span>
     {id.slice(0, 3)}...{id.slice(-3)}
    </span>
   );
  },
 },
 {
  accessorKey: "id",
  header: "Product ID",
  cell: ({ row }) => {
   const id: string = row.original.id;
   if (!id || id.length <= 6) return id;
   return (
    <span>
     {id.slice(0, 3)}...{id.slice(-3)}
    </span>
   );
  },
 },
 {
  accessorKey: "product_code",
  header: "Product code",
 },
 {
  accessorKey: "name",
  header: "Product Name",
 },
 {
  accessorKey: "selling_price",
  header: "Selling price",
  cell: ({ row }) => {
   const sellingPrice = row.original.selling_price;
   const variants = row.original.variants;

   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0 ? (
      (variants ?? []).map((variant) => (
       <div key={variant.name} className="flex gap-2 items-start flex-wrap">
        {variant.options.map((option, index) => (
         <div key={index} className="flex items-center">
          <Badge>{option.option_name}</Badge>:{" "}
          {formatPrice(option.selling_price)}
          {variant.options?.length - 1 !== index && <Dot />}
         </div>
        ))}
       </div>
      ))
     ) : (
      <span>{formatPrice(sellingPrice)}</span>
     )}
    </div>
   );
  },
 },
 {
  accessorKey: "in_stock",
  header: "Stocks",
  cell: ({ row }) => {
   const variants = row.original.variants;
   const inStocks = row.original.in_stock;
   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0 ? (
      (variants ?? []).map((variant) => (
       <div key={variant.name} className="flex gap-2 flex-wrap">
        {variant.options.map((option, index) => (
         <div key={index}>
          <Badge>{option.option_name}</Badge>:{" "}
          <Badge variant={"outline"}>{option.in_stock}</Badge>
         </div>
        ))}
       </div>
      ))
     ) : (
      <span>{inStocks}</span>
     )}
    </div>
   );
  },
 },
 {
  accessorKey: "variants",
  header: "Variants",
  cell: ({ row }) => {
   const variants = row.original.variants;
   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0
      ? (variants ?? []).map((variant) => (
         <div key={variant.name}>
          <Badge>{variant.name}</Badge> :{" "}
          <Badge variant="outline">
           {variant.options.map(
            (option, index) =>
             `${option.option_name}${
              index === variant.options?.length - 1 ? "" : ","
             } `
           )}
          </Badge>
         </div>
        ))
      : "No variant"}
    </div>
   );
  },
 },
 {
  accessorKey: "buying_price",
  header: "Buying price",
  cell: ({ row }) => {
   const buyingPrice = row.original.buying_price;
   const variants = row.original.variants;
   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0 ? (
      (variants ?? []).map((variant) => (
       <div key={variant.name} className="flex gap-2 flex-wrap">
        {variant.options.map((option, index) => (
         <div key={index}>
          <Badge>{option.option_name}</Badge>:{" "}
          <Badge variant={"outline"}>{formatPrice(option.buying_price)}</Badge>
         </div>
        ))}
       </div>
      ))
     ) : (
      <span>{formatPrice(buyingPrice)}</span>
     )}
    </div>
   );
  },
 },
 {
  accessorKey: "packaging_cost",
  header: "Packaging cost",
  cell: ({ row }) => {
   const packagingCost = row.original.packaging_cost;
   return <div>{formatPrice(packagingCost)}</div>;
  },
 },
 {
  accessorKey: "extra_cost",
  header: "Extra cost",
  cell: ({ row }) => {
   const extraCost = row.original.extra_cost;
   return <div>{formatPrice(extraCost)}</div>;
  },
 },
 {
  accessorKey: "total_cost",
  header: "Total cost",
  cell: ({ row }) => {
   const variants = row.original.variants;
   const totalCost = row.original.total_cost;

   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0 ? (
      (variants ?? []).map((variant) => (
       <div key={variant.name} className="flex gap-2 flex-wrap">
        {variant.options.map((option, index) => (
         <div key={index}>
          <Badge>{option.option_name}</Badge>:{" "}
          <Badge variant={"outline"}>{formatPrice(option.total_cost)}</Badge>
         </div>
        ))}
       </div>
      ))
     ) : (
      <span>{formatPrice(totalCost)}</span>
     )}
    </div>
   );
  },
 },
 {
  accessorKey: "profit",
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
     Profit
    </Button>
   );
  },
  cell: ({ row }) => {
   const variants = row.original.variants;
   const profit = row.original.profit;

   return (
    <div className="flex flex-col gap-1">
     {(variants?.length ?? 0) > 0 ? (
      (variants ?? []).map((variant) => (
       <div key={variant.name} className="flex gap-2 flex-wrap">
        {variant.options.map((option, index) => (
         <div key={index}>
          <Badge>{option.option_name}</Badge>:{" "}
          <Badge variant={"outline"}>{formatPrice(option.profit)}</Badge>
         </div>
        ))}
       </div>
      ))
     ) : (
      <span>{formatPrice(profit)}</span>
     )}
    </div>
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
