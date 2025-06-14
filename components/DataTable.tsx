"use client";

import {
 ColumnDef,
 flexRender,
 getCoreRowModel,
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
import { cn } from "@/lib/utils";
import { PostgrestSingleResponse } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import DeleteAlertDialog from "./DeleteAlertDialog";

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 title: string;
 deleteAction: (
  ids: (string | number | undefined)[]
 ) => Promise<PostgrestSingleResponse<null>>;
}

export function DataTable<TData, TValue>({
 columns,
 data,
 className,
 title,
 deleteAction,
 ...props
}: DataTableProps<TData, TValue>) {
 const router = useRouter();
 const [rowSelection, setRowSelection] = useState({});

 const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  onRowSelectionChange: setRowSelection,
  state: {
   rowSelection,
  },
 });
 const selectedRows = table
  .getSelectedRowModel()
  .rows.map((row) => (row.original as { id?: string | number })?.id);
 console.log(selectedRows.length);
 return (
  <div className="">
   <div className="flex justify-between items-center mb-4 h-10">
    <h2 className="text-lg">{title}</h2>
    {/* <Button
      size="icon"
      variant="destructiveOutline"
      onClick={async () => {
       await deleteOrders(selectedRows);
       router.refresh();
       table.toggleAllRowsSelected(false);
      }}>
      <Trash2 />
     </Button> */}
    {selectedRows.length > 0 && (
     <DeleteAlertDialog
      title="Are absolutely sure?"
      subtitle="This action cannot be undone. This will permanently delete the selected data."
      onClick={async () => {
       await deleteAction(selectedRows)
        .catch((error) => toast.error(error))
        .finally(() => {
         router.refresh();
         table.toggleAllRowsSelected(false);
        });
      }}
     />
    )}
   </div>
   <div className={cn("rounded-md border h-auto", className)} {...props}>
    <Table>
     <TableHeader>
      {table.getHeaderGroups().map((headerGroup) => (
       <TableRow key={headerGroup.id}>
        {headerGroup.headers.map((header) => {
         return (
          <TableHead key={header.id}>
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
  </div>
 );
}
