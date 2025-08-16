"use client";

import {
 ColumnDef,
 flexRender,
 getCoreRowModel,
 getSortedRowModel,
 Row,
 SortingState,
 TableMeta,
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
import { cn, copyToClipboard } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ReactNode, startTransition, useEffect, useState } from "react";
import {
 ContextMenu,
 ContextMenuContent,
 ContextMenuItem,
 ContextMenuLabel,
 ContextMenuSeparator,
 ContextMenuTrigger,
} from "../ui/context-menu";

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 setSelectedRows?: (rows: IdType[]) => void;
 setTable?: (table: TableType<TData>) => void;
 contextMenuItems?: {
  name: string;
  action?: (row: Row<TData>) => Promise<void> | void;
  hover?: (row: Row<TData>) => Promise<void> | void;
  href?: {
   link: (row: Row<TData>) => string;
   shallow?: boolean;
   prefetch?: boolean;
   scroll?: boolean;
  };
  variant?: "default" | "destructive";
 }[];
 meta?: TableMeta<TData>;
}

export function DataTable<TData extends { id: IdType }, TValue>({
 columns,
 data,
 className,
 setSelectedRows,
 setTable,
 contextMenuItems,
 ...props
}: DataTableProps<TData, TValue>) {
 const [rowSelection, setRowSelection] = useState({});
 const [contextOpen, setContextOpen] = useState("");
 const [sorting, setSorting] = useState<SortingState>([]);
 const router = useRouter();

 //  const [selectedRows, setSelectedRows] = useState<IdType[]>([]);

 const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  onRowSelectionChange: setRowSelection,
  getRowId: (row) => String(row.id || null),
  state: {
   rowSelection,
   sorting,
  },
  onSortingChange: setSorting,
  getSortedRowModel: getSortedRowModel(),
  meta: {
   updateTable: () => {
    startTransition(() => router.refresh());
   },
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [rowSelection]);

 useEffect(() => {
  if (setTable) setTable(table);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 return (
  <div
   className={cn("rounded-md border h-auto overflow-hidden w-full", className)}
   {...props}>
   <Table>
    <TableHeader className="relative">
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
         {contextMenuItems && (
          <>
           <ContextMenuLabel>Actions</ContextMenuLabel>
           {contextMenuItems?.map((item) => (
            <ContextMenuItem
             key={item.name}
             onClick={() => item.action && item.action(row)}
             onMouseOver={() => item.hover && item.hover(row)}
             variant={item.variant || "default"}
             asChild={!!item.href?.link}>
             {item.href?.link ? (
              <Link
               href={item?.href?.link(row)}
               prefetch={item.href.prefetch}
               shallow={item.href.shallow}
               scroll={item.href.scroll}>
               {item.name}
              </Link>
             ) : (
              item.name
             )}
            </ContextMenuItem>
           ))}
           <ContextMenuSeparator />
          </>
         )}
         {/* <ContextMenuLabel>Copyable</ContextMenuLabel> */}
         <ContextMenuItem onClick={() => copyToClipboard(row.getValue("id"))}>
          Copy Id
         </ContextMenuItem>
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

export const DataTableHeader = ({ children }: { children: ReactNode }) => {
 return (
  <div className="w-full flex flex-col items-center justify-between mb-2 @lg:flex-row gap-2">
   {children}
  </div>
 );
};
