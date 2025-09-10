"use client";

import { OrderRow } from "@/lib/types/orderTypes";
import { cn, formatPrice, normalizePhone } from "@/lib/utils";

import CopyElement from "@/components/global/CopyElement";
import { CustomSheetFooter } from "@/components/global/CustomSheet";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card";
import { useBuildHref } from "@/hooks/useBuildHref";
import { statusOptions } from "@/lib/options";
import { MapPin, Phone, ReceiptText, User2 } from "lucide-react";
import Link from "next/link";
import OrderTableView from "./OrderTableView";

type Props = {
 order: OrderRow | undefined;
 className?: string;
};

const statusVariant: Record<
 string,
 "default" | "secondary" | "outline" | "destructive"
> = {
 PROCESSING: "secondary",
 COMPLETED: "default",
 CANCELED: "destructive",
 RETURNED: "outline",
};

export const getStatusColor = (
 value: string,
 fallback = "text-muted-foreground"
) => statusOptions.find((o) => o.value === value)?.color ?? fallback;

export default function OrderReadOnly({ order, className }: Props) {
 const total = order?.total ?? 0;
 const statusKey = (order?.status ?? "").toUpperCase();
 const badgeVariant = statusVariant[statusKey] ?? "secondary";
 const buildHref = useBuildHref();

 if (!order) return;

 return (
  <>
   <div className={`w-full space-y-6 sheet-body ${className ?? ""}`}>
    {/* Header */}
    <Card className="border">
     <CardHeader className="flex flex-row items-start justify-between space-y-0">
      <div className="flex items-center gap-2">
       <ReceiptText className="h-5 w-5 text-muted-foreground" />
       <CardTitle className="text-lg">Invoice</CardTitle>
      </div>
      <Badge
       variant={badgeVariant}
       className={cn("uppercase", getStatusColor(order?.status ?? ""))}>
       {order?.status ?? "—"}
      </Badge>
     </CardHeader>
     <CardContent className="flex items-center justify-between">
      <div className="space-y-1">
       <div className="text-base text-muted-foreground">Invoice #</div>
       <div className="font-medium">{order?.invoice ?? "—"}</div>
       {!!order?.steadfast_id && (
        <CardDescription>
         <Link
          href={`https://steadfast.com.bd/user/consignment/${order.steadfast_id}`}>
          Steadfast Id: {order?.steadfast_id}
         </Link>
        </CardDescription>
       )}
      </div>
      <div className="text-right">
       <div className="text-base text-muted-foreground">Total</div>
       <div className="text-lg font-bold">{formatPrice(total)}</div>
      </div>
     </CardContent>
    </Card>

    {/* Customer + Delivery */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
     <Card>
      <CardHeader>
       <div className="flex items-center gap-2">
        <User2 className="size-4 text-muted-foreground" />
        <CardTitle>Customer</CardTitle>
       </div>
      </CardHeader>
      <CardContent className="space-y-1">
       <div className="font-medium">{order?.customer.name ?? "—"}</div>
       <CopyElement
        copy={normalizePhone(order?.customer.phone)}
        className="flex items-center gap-2 text-muted-foreground mt-auto">
        <Phone className="h-3.5 w-3.5" />
        <Link
         href={`tel:${order?.customer.phone}`}
         className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}>
         {order?.customer.phone ?? "—"}
        </Link>
       </CopyElement>
       {order.customer.alternative_phone && (
        <CopyElement
         copy={normalizePhone(order?.customer.alternative_phone)}
         className="flex items-center gap-2 text-muted-foreground mt-auto">
         <Phone className="h-3.5 w-3.5" />
         <Link
          href={`tel:${order?.customer.alternative_phone}`}
          className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}>
          {order?.customer.alternative_phone ?? "—"}
         </Link>
        </CopyElement>
       )}
      </CardContent>
     </Card>

     <Card>
      <CardHeader>
       <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <CardTitle className="">Delivery</CardTitle>
       </div>
      </CardHeader>
      <CardContent className="space-y-1">
       <div className="">{order?.customer.address ?? "—"}</div>
       <div className=" text-muted-foreground">
        {order?.delivery_area && `${order?.delivery_area}, `}
        {order?.delivery_city ?? "—"}
       </div>
      </CardContent>
     </Card>
    </div>

    {/* Items */}
    <Card>
     <CardHeader className="pb-2">
      <CardTitle className="">Items</CardTitle>
     </CardHeader>
     <CardContent>{order && <OrderTableView order={order} />}</CardContent>
    </Card>

    {!!order.note && (
     <Card>
      <CardHeader>
       <CardTitle className="">Note</CardTitle>
      </CardHeader>
      <CardContent>
       <p>{order.note}</p>
      </CardContent>
     </Card>
    )}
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
