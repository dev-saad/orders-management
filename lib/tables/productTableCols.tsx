"use client";

import { Badge } from "@/components/ui/badge";
import { ColumnDef } from "@tanstack/react-table";
import { Dot } from "lucide-react";
import { ProductRow } from "../types/productTypes";
import { formatPrice } from "../utils";

export const productColumns: ColumnDef<ProductRow, unknown>[] = [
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
  cell: ({ row }) => {
   const name = row.original.name;
   const alternativeName = row.original.alternative_name;
   return (
    <div>
     <p>
      {name}
      {!!alternativeName && ` / ${alternativeName}`}
     </p>
    </div>
   );
  },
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
  accessorKey: "category.name",
  header: "Category",
 },
];
