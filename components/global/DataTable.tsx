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
 VisibilityState,
} from "@tanstack/react-table";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
 Table,
 TableBody,
 TableCell,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { cn, copyToClipboard } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
 Fragment,
 ReactNode,
 startTransition,
 useEffect,
 useMemo,
 useState,
} from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import {
 ContextMenu,
 ContextMenuContent,
 ContextMenuItem,
 ContextMenuLabel,
 ContextMenuSeparator,
 ContextMenuTrigger,
} from "../ui/context-menu";
import { Separator } from "../ui/separator";
import { P } from "./typography/P";

type Variant = "table" | "cards";

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 variant?: Variant;
 setSelectedRows?: (rows: string[]) => void;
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
 visibleCardCols?: number;
 maxCardHeight?: string;
 hiddenColumns?: string[];
 onDoubleClick?: (e: Row<TData>) => void;

 // NEW: choose which column id/accessorKey to display in card header
 cardHeaderAccessor?: string; // defaults to "id"
}

export function DataTable<TData, TValue>({
 columns,
 data,
 className,
 variant = "table",
 setSelectedRows,
 setTable,
 contextMenuItems,
 visibleCardCols = 3,
 maxCardHeight,
 hiddenColumns,
 onDoubleClick,
 // NEW:
 cardHeaderAccessor = "id",
 ...props
}: DataTableProps<TData, TValue>) {
 const [rowSelection, setRowSelection] = useState({});
 const [contextOpen, setContextOpen] = useState("");
 const [sorting, setSorting] = useState<SortingState>([]);
 const router = useRouter();
 const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
  Object.fromEntries((hiddenColumns ?? []).map((id) => [id, false]))
 );

 // per-card expand state
 const [expandedCards, setExpandedCards] = useState<Set<string>>(
  () => new Set()
 );
 const toggleExpanded = (id: string) =>
  setExpandedCards((prev) => {
   const next = new Set(prev);
   if (next.has(id)) {
    next.delete(id);
   } else {
    next.add(id);
   }
   return next;
  });

 const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  onRowSelectionChange: setRowSelection,
  getRowId: (row) => {
   const id = (row as { id?: string }).id;
   if (!id) {
    toast.error("Row is missing an id");
    throw new Error("Row is missing an id");
   }
   return id;
  },
  state: {
   rowSelection,
   sorting,
   columnVisibility,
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
     .rows.map((row) => (row.original as { id: string })?.id)
   );
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [rowSelection]);

 useEffect(() => {
  if (setTable) setTable(table);
  setColumnVisibility((v) => ({ ...v }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 // Hide checkbox & id in card grid (id is used in title by default)
 const visibleColumnsForCards = useMemo(
  () =>
   table
    .getVisibleFlatColumns()
    .filter((c) => !["select", "id"].includes(c.id)),
  [table]
 );

 return (
  <div
   className={cn(
    "h-auto overflow-hidden w-full",
    className,
    variant === "table" && "rounded-md border"
   )}
   {...props}>
   {variant === "table" ? (
    <Table>
     <TableHeader className="relative">
      {table.getHeaderGroups().map((headerGroup) => (
       <TableRow key={headerGroup.id}>
        {headerGroup.headers.map((header) => (
         <TableHead
          key={header.id}
          className="text-accent bg-accent-foreground [&:has([role=checkbox])]:pr-2">
          {header.isPlaceholder
           ? null
           : flexRender(header.column.columnDef.header, header.getContext())}
         </TableHead>
        ))}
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
   ) : (
    <div>
     {table.getRowModel().rows?.length ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
       {table.getRowModel().rows.map((row) => {
        const isExpanded = expandedCards.has(row.id);
        const colsForThisCard = isExpanded
         ? visibleColumnsForCards
         : visibleColumnsForCards.slice(0, visibleCardCols);

        return (
         <ContextMenu
          key={row.id}
          onOpenChange={(value) => setContextOpen(value ? row.id : "")}>
          <div
           className={cn(
            "h-full flex flex-col",
            !isExpanded && maxCardHeight ? maxCardHeight : "h-fit"
           )}>
           <ContextMenuTrigger asChild>
            <Card
             className={cn(
              "transition-colors overflow-hidden flex-1 rounded-b-none",
              row.getIsSelected() || contextOpen === row.id
               ? "ring-2 ring-accent bg-accent"
               : "hover:bg-primary-foreground"
             )}
             onDoubleClick={() => onDoubleClick && onDoubleClick(row)}>
             <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              {/* Card Title from configurable accessor (default: id) */}
              <CardTitle className="text-base font-semibold truncate max-w-[75%]">
               {(() => {
                const key = cardHeaderAccessor || "id";
                let val: unknown;

                try {
                 // Will work even if the column is hidden, as long as it exists in the table
                 val = row.getValue(key as string);
                } catch {
                 val = undefined;
                }

                if (val == null || val === "") {
                 // Fallback to first visible cell
                 const firstCell =
                  row.getVisibleCells().find((c) => c.column.id !== "select") ??
                  row.getVisibleCells()[0];
                 if (!firstCell) return "Row";
                 return flexRender(
                  firstCell.column.columnDef.cell,
                  firstCell.getContext()
                 );
                }

                // Nice short form for IDs
                if (
                 typeof val === "string" &&
                 (key === "id" || key.toLowerCase().includes("id"))
                ) {
                 return val.length > 8
                  ? `#${val.slice(0, 3)}…${val.slice(-3)}`
                  : val;
                }

                return typeof val === "string" || typeof val === "number"
                 ? val
                 : String(val);
               })()}
              </CardTitle>

              {/* Selection */}
              <Checkbox
               checked={row.getIsSelected()}
               onCheckedChange={(value) => row.toggleSelected(!!value)}
               aria-label="Select card"
              />
             </CardHeader>

             <CardContent>
              <div className="flex flex-col gap-4" id={`row-${row.id}-details`}>
               {colsForThisCard.map((col) => {
                const cell = row
                 .getVisibleCells()
                 .find((c) => c.column.id === col.id);
                if (!cell) return null;

                const headerLabel =
                 typeof col.columnDef.header === "string"
                  ? col.columnDef.header
                  : col.id
                     .replace(/_/g, " ")
                     .replace(/\b\w/g, (m) => m.toUpperCase());

                const rendered = flexRender(
                 cell.column.columnDef.cell,
                 cell.getContext()
                );

                const isPrimitive =
                 typeof rendered === "string" || typeof rendered === "number";

                return (
                 <Fragment key={col.id}>
                  <div className="column min-w-0">
                   <span className="block text-xs uppercase tracking-wide text-muted-foreground">
                    {headerLabel}
                   </span>

                   {isPrimitive ? (
                    <P className="mt-1 text-sm break-words">{rendered}</P>
                   ) : (
                    <div className="mt-1 text-sm break-words">{rendered}</div>
                   )}
                  </div>
                  <Separator className="last:hidden" />
                 </Fragment>
                );
               })}
              </div>
             </CardContent>
            </Card>
           </ContextMenuTrigger>

           {/* Expand / Collapse */}
           <Button
            variant="outline"
            className="border-t rounded-t-none mt-auto w-full"
            onClick={() => toggleExpanded(row.id)}
            aria-expanded={isExpanded}
            aria-controls={`row-${row.id}-details`}>
            {isExpanded ? "Collapse" : "Expand"}
           </Button>
          </div>

          {/* Context menu (same behavior as in table) */}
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
           <ContextMenuItem onClick={() => copyToClipboard(row.getValue("id"))}>
            Copy Id
           </ContextMenuItem>
          </ContextMenuContent>
         </ContextMenu>
        );
       })}
      </div>
     ) : (
      <div className="h-24 grid place-items-center text-sm text-muted-foreground min-h-[60dvh]">
       No results.
      </div>
     )}
    </div>
   )}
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
