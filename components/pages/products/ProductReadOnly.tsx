"use client";

import CopyElement from "@/components/global/CopyElement";
import { CustomSheetFooter } from "@/components/global/CustomSheet";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
 Table,
 TableBody,
 TableCell,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { useBuildHref } from "@/hooks/useBuildHref";
import { ProductRow } from "@/lib/types/productTypes";
import { cn, formatPrice } from "@/lib/utils";
import { LucideIcon, Package, Tag, Wallet } from "lucide-react";
import Link from "next/link";
import { Fragment, useMemo } from "react";

export default function ProductReadOnly({ product }: { product: ProductRow }) {
 const buildHref = useBuildHref();
 const hasVariants = (product.variants?.length ?? 0) > 0;

 const summary = useMemo(() => {
  const unitCost = product.total_cost;

  const unitProfit = product.profit;

  const totalStock = hasVariants
   ? (product.variants ?? []).reduce(
      (sum, v) => sum + v.options.reduce((s, o) => s + (o.in_stock || 0), 0),
      0
     )
   : Number(product.in_stock || 0);

  const inventoryValue = hasVariants
   ? (product.variants ?? []).reduce(
      (sum, v) =>
       sum +
       v.options.reduce((s, o) => s + (o.selling_price || 0) * o.in_stock, 0),
      0
     )
   : (product.selling_price ?? 0) * (totalStock || 0);

  return {
   unitCost,
   unitProfit,
   totalStock,
   inventoryValue,
  };
 }, [product, hasVariants]);

 return (
  <>
   <div className="space-y-4 sheet-body">
    {/* Header */}
    <Card>
     <CardHeader className="flex flex-col gap-2 @sm:flex-row @sm:items-center @sm:justify-between">
      <div className="space-y-1">
       <CardTitle className="flex items-center gap-2">
        {product.name}
        <Badge
         variant={summary.totalStock > 0 ? "default" : "secondary"}
         className={cn(
          summary.totalStock > 0
           ? "bg-green-600 hover:bg-green-600 text-white"
           : "bg-muted text-muted-foreground"
         )}>
         {summary.totalStock > 0 ? "In stock" : "Out of stock"}
        </Badge>
        {hasVariants && <Badge variant="outline">Variants</Badge>}
       </CardTitle>

       <CopyElement copy={product.product_code ?? ""}>
        {product.product_code}
       </CopyElement>
      </div>

      {/* Quick KPIs */}
      <div className="grid grid-cols-2 gap-2 @sm:grid-cols-4 w-full @sm:w-auto">
       {!hasVariants && (
        <>
         <Kpi
          icon={Tag}
          label="Selling"
          value={formatPrice(product.selling_price || 0)}
         />
         <Kpi
          icon={Wallet}
          label="Unit profit"
          value={formatPrice(summary.unitProfit)}
          muted={summary.unitProfit <= 0}
         />
        </>
       )}
       <Kpi icon={Package} label="Stock" value={String(summary.totalStock)} />
       <Kpi
        icon={Wallet}
        label="Inventory value"
        value={formatPrice(summary.inventoryValue)}
       />
      </div>
     </CardHeader>

     <CardContent className="space-y-4">
      {/* Cost breakdown */}
      <div className="rounded-lg border p-3">
       <div className="text-sm font-medium mb-2">Cost breakdown</div>
       <div className="grid grid-cols-1 @md:grid-cols-4 gap-2 text-sm">
        <Row label="Buying" value={formatPrice(product.buying_price || 0)} />
        <Row
         label="Packaging"
         value={formatPrice(product.packaging_cost || 0)}
        />
        <Row label="Extra" value={formatPrice(product.extra_cost || 0)} />
        <Row
         label="Total cost"
         value={formatPrice(
          (product.buying_price || 0) +
           (product.packaging_cost || 0) +
           (product.extra_cost || 0)
         )}
        />
       </div>
      </div>

      {/* Variants / Options */}
      {hasVariants ? (
       <div className="space-y-3">
        <div className="text-sm font-medium">Variants</div>
        <div className="space-y-4">
         {product.variants!.map((v, vi) => (
          <Fragment key={`${v.name}-${vi}`}>
           <div className="text-sm font-semibold">{v.name}</div>
           <div className="rounded-md border overflow-hidden">
            <Table>
             <TableHeader>
              <TableRow>
               <TableHead className="w-[40%]">Option</TableHead>
               <TableHead className="text-right">Buying</TableHead>
               <TableHead className="text-right">Selling</TableHead>
               <TableHead className="text-right">Profit</TableHead>
               <TableHead className="text-right">In stock</TableHead>
              </TableRow>
             </TableHeader>
             <TableBody>
              {v.options.map((o, oi) => (
               <TableRow key={o.id ?? `${vi}-${oi}-${o.option_name}`}>
                <TableCell className="font-medium">
                 <Badge variant="outline" className="px-2 py-1">
                  {o.option_name || "—"}
                 </Badge>
                </TableCell>
                <TableCell className="text-right">
                 {formatPrice(Number(o.buying_price) || 0)}
                </TableCell>
                <TableCell className="text-right">
                 {formatPrice(Number(o.selling_price) || 0)}
                </TableCell>
                <TableCell className="text-right">
                 {formatPrice(Number(o.profit) || 0)}
                </TableCell>
                <TableCell className="text-right">
                 {Number(o.in_stock) || 0}
                </TableCell>
               </TableRow>
              ))}
             </TableBody>
            </Table>
           </div>
           {vi !== product.variants!.length - 1 && <Separator />}
          </Fragment>
         ))}
        </div>
       </div>
      ) : (
       <div className="rounded-lg border p-3">
        <div className="text-sm font-medium mb-2">Stock</div>
        <div className="text-sm">
         This product has no variants. In-stock:{" "}
         <span className="font-semibold">{Number(product.in_stock || 0)}</span>
        </div>
       </div>
      )}
     </CardContent>
    </Card>
   </div>
   <CustomSheetFooter
    closeBtnName="Close"
    submitBtn={
     <Link href={buildHref("edit", true)} className={cn(buttonVariants({}))}>
      Edit
     </Link>
    }
   />
  </>
 );
}

/** ——— Tiny presentational helpers ——— */
function Kpi({
 icon: Icon,
 label,
 value,
 muted,
}: {
 icon: LucideIcon;
 label: string;
 value: string;
 muted?: boolean;
}) {
 return (
  <div className="rounded-lg border p-2">
   <div className="flex items-center gap-2 text-xs text-muted-foreground">
    <Icon className="h-3.5 w-3.5" />
    {label}
   </div>
   <div className={cn("mt-1 text-sm font-semibold", muted && "opacity-70")}>
    {value}
   </div>
  </div>
 );
}

function Row({ label, value }: { label: string; value: string }) {
 return (
  <div className="flex items-center justify-between rounded-md bg-muted/40 px-2 py-1.5">
   <span className="text-muted-foreground">{label}</span>
   <span className="font-medium">{value}</span>
  </div>
 );
}
