"use client";

import {
 ColumnDef,
 flexRender,
 getCoreRowModel,
 Row,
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
import { useEffect, useState } from "react";
import {
 ContextMenu,
 ContextMenuContent,
 ContextMenuItem,
 ContextMenuTrigger,
} from "../ui/context-menu";

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 setSelectedRows?: (rows: IdType[]) => void;
 setTable?: (table: TableType<TData>) => void;
 deleteAction?: (row: Row<TData>) => Promise<void>;
}

export function DataTable<TData extends { id: IdType }, TValue>({
 columns,
 data,
 className,
 setSelectedRows,
 setTable,
 deleteAction,
 ...props
}: DataTableProps<TData, TValue>) {
 const [rowSelection, setRowSelection] = useState({});
 const [contextOpen, setContextOpen] = useState("");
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
       <ContextMenu
        key={row.id}
        onOpenChange={(value) => setContextOpen(value ? row.id : "")}>
        <ContextMenuTrigger asChild>
         <TableRow
          data-state={
           (row.getIsSelected() || contextOpen === row.id) && "selected"
          }>
          {row.getVisibleCells().map((cell) => (
           <TableCell key={cell.id}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
           </TableCell>
          ))}
         </TableRow>
        </ContextMenuTrigger>
        <ContextMenuContent>
         {deleteAction && (
          <ContextMenuItem onClick={() => deleteAction(row)}>
           Delete
          </ContextMenuItem>
         )}
        </ContextMenuContent>
       </ContextMenu>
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
