"use client";

import {
 ColumnDef,
 flexRender,
 getCoreRowModel,
 Table as TableType,
 useReactTable,
} from "@tanstack/react-table";

import {
 Table,
 TableBody,
 TableCell,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { IdType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PostgrestSingleResponse } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 setSelectedRows?: (rows: IdType[]) => void;
 setTable?: (table: TableType<TData>) => void;
 deleteAction?: (ids: IdType[]) => Promise<PostgrestSingleResponse<null>>;
}

export function DataTable<TData extends { id: IdType }, TValue>({
 columns,
 data,
 className,
 setSelectedRows,
 setTable,
 ...props
}: DataTableProps<TData, TValue>) {
 const [rowSelection, setRowSelection] = useState({});
 //  const [selectedRows, setSelectedRows] = useState<IdType[]>([]);

 const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  onRowSelectionChange: setRowSelection,
  getRowId: (row) => String(row.id || ""),
  state: {
   rowSelection,
  },
 });
 useEffect(() => {
  if (setSelectedRows) {
   setSelectedRows(
    table
     .getSelectedRowModel()
     .rows.map((row) => (row.original as { id?: string | number })?.id)
   );
  }
 }, [rowSelection]);
 useEffect(() => {
  if (setTable) setTable(table);
 }, []);
 return (
  <div
   className={cn("rounded-md border h-auto overflow-hidden", className)}
   {...props}>
   <Table>
    <TableHeader className="">
     {table.getHeaderGroups().map((headerGroup) => (
      <TableRow key={headerGroup.id}>
       {headerGroup.headers.map((header) => {
        return (
         <TableHead
          key={header.id}
          className="text-accent bg-accent-foreground [&:has([role=checkbox])]:pr-2">
          {header.isPlaceholder
           ? null
           : flexRender(header.column.columnDef.header, header.getContext())}
         </TableHead>
        );
       })}
      </TableRow>
     ))}
    </TableHeader>
    <TableBody>
     {table.getRowModel().rows?.length ? (
      table.getRowModel().rows.map((row) => (
       <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
        {row.getVisibleCells().map((cell) => (
         <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
         </TableCell>
        ))}
       </TableRow>
      ))
     ) : (
      <TableRow>
       <TableCell colSpan={columns.length} className="h-24 text-center">
        No results.
       </TableCell>
      </TableRow>
     )}
    </TableBody>
   </Table>
  </div>
 );
}
