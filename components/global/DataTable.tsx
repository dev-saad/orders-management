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
import { cn } from "@/lib/utils";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
 Fragment,
 ReactNode,
 startTransition,
 useEffect,
 useMemo,
 useRef,
 useState,
} from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import {
 ContextMenu,
 ContextMenuContent,
 ContextMenuItem,
 ContextMenuLabel,
 ContextMenuSub,
 ContextMenuSubContent,
 ContextMenuSubTrigger,
 ContextMenuTrigger,
} from "../ui/context-menu";
import { Separator } from "../ui/separator";
import H4 from "./typography/H4";
import { P } from "./typography/P";

type Variant = "table" | "cards";

type ContextMenuItemsType<TData> = {
 header?: string;
 name: string;
 id?: string;
 Icon?: LucideIcon;
 action?: (args: {
  rowIds: string[];
  rows: Row<TData>[];
 }) => Promise<void> | void;
 hover?: (row: Row<TData>) => Promise<void> | void;
 href?: {
  link: (row: Row<TData>) => string;
  shallow?: boolean;
  prefetch?: boolean;
  scroll?: boolean;
  replace?: boolean;
 };
 variant?: "default" | "destructive";
 hidden?: boolean;
 subItems?: {
  name: string;
  action: (args: {
   rowIds: string[];
   rows: Row<TData>[];
  }) => Promise<void> | void;
  hidden?: boolean;
 }[];
};

interface DataTableProps<TData, TValue> {
 columns: ColumnDef<TData, TValue>[];
 data: TData[];
 className?: string;
 variant?: Variant;
 setSelectedRows?: (rows: string[]) => void;
 setTable?: (table: TableType<TData>) => void;
 contextMenuItems?: ContextMenuItemsType<TData>[];
 meta?: TableMeta<TData>;
 visibleCardCols?: number;
 maxCardHeight?: string;
 hiddenColumns?: string[];
 onDoubleClick?: (e: Row<TData>) => void;
 // NEW: choose which column id/accessorKey to display in card header
 cardHeaderAccessor?: string; // defaults to "id"
 // NEW: built-in selection control
 selectable?: boolean; // defaults to true
 badges?: string[];
 // It will the id form the context menus ids
 headerActions?: string[];
 title?: string;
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
 cardHeaderAccessor = "id",
 selectable = true,
 badges,
 headerActions,
 title,
 ...props
}: DataTableProps<TData, TValue>) {
 const [rowSelection, setRowSelection] = useState({});
 const [contextOpen, setContextOpen] = useState("");
 const [sorting, setSorting] = useState<SortingState>([]);
 const router = useRouter();
 const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
  Object.fromEntries((hiddenColumns ?? []).map((id) => [id, false]))
 );

 const [parent] = useAutoAnimate({ duration: 180, easing: "ease-in-out" });

 // per-card expand state
 const [expandedCards, setExpandedCards] = useState<Set<string>>(
  () => new Set()
 );
 const toggleExpanded = (id: string) =>
  setExpandedCards((prev) => {
   const next = new Set(prev);
   if (next.has(id)) next.delete(id);
   else next.add(id);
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
    table.getSelectedRowModel().rows.map((row) => row.getValue("id"))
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
  () => table.getVisibleFlatColumns().filter((c) => c.id !== "id"),
  [table]
 );

 /** ---------- Shift-select range support (works for table + cards) ---------- */
 const lastSelectedId = useRef<string | null>(null);
 const shiftDownRef = useRef(false);

 function selectRange(fromId: string, toId: string, checked: boolean) {
  const rows = table.getRowModel().rows;
  const start = rows.findIndex((r) => r.id === fromId);
  const end = rows.findIndex((r) => r.id === toId);
  if (start === -1 || end === -1) return;

  const [a, b] = start < end ? [start, end] : [end, start];
  setRowSelection((prev) => {
   const next: Record<string, boolean> = { ...prev };
   for (const r of rows.slice(a, b + 1)) {
    next[r.id] = checked;
   }
   return next;
  });
 }

 function handleRowCheck(row: Row<TData>, checked: boolean) {
  if (shiftDownRef.current && lastSelectedId.current) {
   selectRange(lastSelectedId.current, row.id, checked);
  } else {
   row.toggleSelected(checked);
  }
  lastSelectedId.current = row.id;
  shiftDownRef.current = false;
 }

 function handleHeaderCheck(checked: boolean) {
  // “Select all on page” keeps your previous behavior
  table.toggleAllPageRowsSelected(checked);
  lastSelectedId.current = null;
  shiftDownRef.current = false;
 }

 function getCellById(row: Row<TData>, colId: string) {
  // uses visible cells; if you later hide a badge column, switch to row.getAllCells()
  return (row.getAllCells() ?? row.getVisibleCells()).find(
   (c) => c.column.id === colId
  );
 }

 return (
  <div>
   {selectable && table.getRowModel().rows.length > 0 && (
    <div className="flex items-center justify-between mb-3 gap-5">
     {title && <H4 className="mb-0 text-lg font-medium">{title}</H4>}
     {variant === "cards" && (
      <label className="inline-flex items-center gap-2 select-none">
       <Checkbox
        checked={
         table.getIsAllPageRowsSelected() ||
         (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(v) => handleHeaderCheck(!!v)}
        aria-label="Select all cards"
       />
       <span className="text-sm">Select all</span>
      </label>
     )}

     <span className="text-xs text-muted-foreground ml-auto">
      {table.getSelectedRowModel().rows.length} selected
     </span>
    </div>
   )}
   <div
    className={cn(
     "h-auto w-full ",
     className,
     variant === "table" && "rounded-md border overflow-x-auto"
    )}
    {...props}>
    {variant === "table" ? (
     <Table>
      <TableHeader className="relative">
       {table.getHeaderGroups().map((headerGroup) => (
        <TableRow key={headerGroup.id}>
         {/* NEW: selection header cell */}
         {selectable && (
          <TableHead className="w-[42px] text-accent bg-accent-foreground [&:has([role=checkbox])]:pr-2">
           <Checkbox
            checked={
             table.getIsAllPageRowsSelected() ||
             (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onPointerDown={(e) => (shiftDownRef.current = e.shiftKey)}
            onCheckedChange={(v) => handleHeaderCheck(!!v)}
            aria-label="Select all"
            className="dark:border-accent data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground dark:data-[state=checked]:bg-accent data-[state=checked]:border-accent"
           />
          </TableHead>
         )}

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
            {/* NEW: selection cell per row */}
            {selectable && (
             <TableCell className="w-[42px]">
              <Checkbox
               checked={row.getIsSelected()}
               onPointerDown={(e) => (shiftDownRef.current = e.shiftKey)}
               onCheckedChange={(value) => handleRowCheck(row, !!value)}
               aria-label="Select row"
              />
             </TableCell>
            )}

            {row.getVisibleCells().map((cell) => (
             <TableCell key={cell.id}>
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
             </TableCell>
            ))}
           </TableRow>
          </ContextMenuTrigger>

          {/* Context menu identical to before */}
          <DataContextMenu
           row={row}
           table={table}
           contextMenuItems={contextMenuItems}
           contextOpen={contextOpen}
          />
         </ContextMenu>
        ))
       ) : (
        <TableRow>
         <TableCell
          colSpan={columns.length + (selectable ? 1 : 0)}
          className="h-24 text-center">
          No results.
         </TableCell>
        </TableRow>
       )}
      </TableBody>
     </Table>
    ) : (
     <div>
      {/* --- Cards view: Select All / Deselect All control bar --- */}
      {table.getRowModel().rows?.length ? (
       <div
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3"
        ref={parent}>
        {table.getRowModel().rows.map((row) => {
         const isExpanded = expandedCards.has(row.id);
         const colsForThisCard = isExpanded
          ? visibleColumnsForCards
          : visibleColumnsForCards.slice(0, visibleCardCols);
         const selectedIds = table.getSelectedRowModel().rows.map((r) => r.id);

         // The row that *actually* opened the menu. Fallback to current row.id if needed.
         const anchorId = contextOpen || row.id;

         // If the anchor row is in the selected set, use all selected. Else, use only anchor.
         const finalRowIds =
          selectedIds.length > 0 && selectedIds.includes(anchorId)
           ? selectedIds
           : [anchorId];

         const finalRows =
          selectedIds.length > 0 && selectedIds.includes(anchorId)
           ? table.getSelectedRowModel().rows
           : [row];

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
               "transition-colors overflow-hidden flex-1 rounded-b-none group",
               row.getIsSelected() || contextOpen === row.id
                ? "ring-2 ring-accent bg-accent"
                : "hover:bg-primary-foreground"
              )}
              onDoubleClick={() => onDoubleClick && onDoubleClick(row)}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
               <CardTitle className="text-base font-semibold truncate max-w-[90%] flex items-center gap-1 w-full">
                {(() => {
                 const key = cardHeaderAccessor || "id";
                 let val: unknown;
                 try {
                  val = row.getValue(key as string);
                 } catch {
                  val = undefined;
                 }

                 if (val == null || val === "") {
                  const firstCell =
                   row
                    .getVisibleCells()
                    .find((c) => c.column.id !== "select") ??
                   row.getVisibleCells()[0];
                  if (!firstCell) return "Row";
                  return flexRender(
                   firstCell.column.columnDef.cell,
                   firstCell.getContext()
                  );
                 }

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

                {/* Badges from rendered cells */}
                {!!badges &&
                 badges.map((colId) => {
                  const cell = getCellById(row, colId);
                  if (!cell) return null;

                  const rendered = flexRender(
                   cell.column.columnDef.cell,
                   cell.getContext()
                  );
                  if (!rendered) return null;

                  return (
                   <span
                    key={colId}
                    className="inline-flex items-center first:ml-1">
                    {rendered}
                   </span>
                  );
                 })}

                {!!headerActions &&
                 contextMenuItems?.map(
                  (menu) =>
                   menu.id &&
                   headerActions.includes(menu.id) && (
                    <Button
                     key={menu.id}
                     size="icon"
                     variant="ghost"
                     className="size-7 md:opacity-0 md:pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
                     onClick={() =>
                      menu.action?.({ rowIds: finalRowIds, rows: finalRows })
                     }
                     asChild={!!menu.href}>
                     {menu.href?.link ? (
                      <Link
                       href={menu.href.link(row)}
                       prefetch={menu.href.prefetch}
                       shallow={menu.href.shallow}
                       scroll={menu.href.scroll}>
                       {menu.Icon ? <menu.Icon /> : menu.name}
                      </Link>
                     ) : (
                      menu.name
                     )}
                    </Button>
                   )
                 )}
               </CardTitle>

               {/* NEW: card checkbox (Shift-select aware) */}
               {selectable && (
                <Checkbox
                 checked={row.getIsSelected()}
                 onPointerDown={(e) => (shiftDownRef.current = e.shiftKey)}
                 onCheckedChange={(value) => handleRowCheck(row, !!value)}
                 aria-label="Select card"
                />
               )}
              </CardHeader>

              <CardContent>
               <div
                className="flex flex-col gap-4"
                id={`row-${row.id}-details`}>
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

           {/* Context menu (same as before) */}
           <DataContextMenu
            row={row}
            table={table}
            contextMenuItems={contextMenuItems}
            contextOpen={contextOpen}
           />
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
  </div>
 );
}

export const DataTableHeader = ({ children }: { children: ReactNode }) => {
 return (
  <div className="w-full flex items-center justify-between mb-4 gap-2">
   {children}
  </div>
 );
};

export const DataContextMenu = <TData,>({
 contextMenuItems,
 table,
 row,
 contextOpen,
}: {
 contextMenuItems?: ContextMenuItemsType<TData>[];
 table: TableType<TData>;
 row: Row<TData>;
 contextOpen: string; // pass the row.id that opened the menu (or "")
}) => {
 // Selected row ids (by table row.id, not accessor value)
 const selectedIds = table.getSelectedRowModel().rows.map((r) => r.id);

 // The row that *actually* opened the menu. Fallback to current row.id if needed.
 const anchorId = contextOpen || row.id;

 // If the anchor row is in the selected set, use all selected. Else, use only anchor.
 const finalRowIds =
  selectedIds.length > 0 && selectedIds.includes(anchorId)
   ? selectedIds
   : [anchorId];

 const finalRows =
  selectedIds.length > 0 && selectedIds.includes(anchorId)
   ? table.getSelectedRowModel().rows
   : [row];

 const includesContextOpen = !!selectedIds.find((id) => id === row.id);

 return (
  <ContextMenuContent>
   {contextMenuItems &&
    contextMenuItems.map((item, index) => (
     <Fragment key={item.id ?? `${item.name}-${index}`}>
      {item.header && (
       <div>
        <ContextMenuLabel>{item.header}</ContextMenuLabel>
        <Separator className="mb-1" />
       </div>
      )}

      {item.subItems && (
       <ContextMenuSub>
        <ContextMenuSubTrigger
         className="gap-2"
         hidden={item.hidden && includesContextOpen}>
         {item.name} {includesContextOpen ? "Selected" : ""}
        </ContextMenuSubTrigger>

        <ContextMenuSubContent
         className="w-44"
         hidden={item.hidden && includesContextOpen}>
         {item.subItems.map(({ action, name, hidden }, subIndex) => (
          <ContextMenuItem
           key={`${item.name}-${name ?? "sub"}-${subIndex}`}
           onClick={() => {
            action?.({ rowIds: finalRowIds, rows: finalRows });
           }}
           hidden={hidden && includesContextOpen}>
           {name}
          </ContextMenuItem>
         ))}
        </ContextMenuSubContent>
       </ContextMenuSub>
      )}

      {!!!item.subItems && (
       <ContextMenuItem
        onClick={() => item.action?.({ rowIds: finalRowIds, rows: finalRows })}
        onMouseOver={() => item.hover?.(row)}
        variant={item.variant ?? "default"}
        asChild={!!item.href?.link}
        hidden={item.hidden && includesContextOpen}
        className={cn(item.hidden && includesContextOpen && "hidden")}>
        {item.href?.link ? (
         <Link
          href={item.href.link(row)}
          prefetch={item.href.prefetch}
          shallow={item.href.shallow}
          scroll={item.href.scroll}
          replace={item.href.replace}>
          {item.Icon && <item.Icon />}
          {item.name} {includesContextOpen ? "Selected" : ""}
         </Link>
        ) : (
         <>
          {item.Icon && <item.Icon />}
          {item.name + ` ${includesContextOpen ? "Selected" : ""}`}
         </>
        )}
       </ContextMenuItem>
      )}
     </Fragment>
    ))}
  </ContextMenuContent>
 );
};
