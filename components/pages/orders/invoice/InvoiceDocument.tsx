import Img from "@/components/global/Image";
import { P } from "@/components/global/typography/P";
import OrderTableView from "@/components/pages/orders/OrderTableView";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { OrderRow } from "@/lib/types/orderTypes";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import Link from "next/link";

const InvoiceDocument = ({
 order,
 pdf,
}: {
 order: OrderRow;
 pdf?: boolean;
}) => {
 const printDate = format(new Date(order.created_at), "PPP");

 return (
  <div
   className={cn(
    "mx-auto max-w-[794px] print:max-w-none print:w-[220mm] p-6 sm:p-8 rounded-lg shadow print:shadow-none print:p-0 print:rounded-none flex flex-col gap-6 print:gap-0 min-h-dvh",
    pdf && "shadow-none"
   )}>
   {/* Top: Brand + Meta */}
   <Card className="border-0 shadow-none py-0">
    <CardHeader className="p-0">
     <div className="flex items-center justify-between">
      <CardTitle className="text-2xl">Invoice</CardTitle>
      <CardDescription>{printDate}</CardDescription>
     </div>
    </CardHeader>
   </Card>

   <Separator className="print:hidden" />

   {/* Parties */}
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 print:gap-3">
    <Card
     className={cn(
      "border print:border-none print:shadow-none gap-4",
      pdf && "shadow-none"
     )}>
     <CardHeader className="">
      <div className="flex justify-between">
       <div>
        <CardTitle className="text-base">Bill To</CardTitle>
        <CardDescription>Customer details</CardDescription>
       </div>
       <div className="text-left sm:text-right">
        <P className="uppercase tracking-wide text-muted-foreground text-xs">
         Invoice No.
        </P>
        <P className="font-medium">{order.invoice}</P>
        {!!order?.steadfast_id && (
         <CardDescription className="text-xs">
          <Link
           href={`https://steadfast.com.bd/user/consignment/${order.steadfast_id}`}
           target="_blank">
           Steadfast Id: {order?.steadfast_id}
          </Link>
         </CardDescription>
        )}
       </div>
      </div>
     </CardHeader>
     <CardContent className="pt-0">
      <div className="space-y-1 text-sm">
       <P>{order.customer?.name || "Walk-in Customer"}</P>
       <P>
        Phone: {order.customer.phone}{" "}
        {order.customer.alternative_phone &&
         " / " + order.customer.alternative_phone}
       </P>
       <P>{order.delivery_address || order.customer?.address}</P>
       <P>
        {order?.delivery_area && `${order?.delivery_area}, `}
        {order?.delivery_city ?? "—"}
       </P>
      </div>
     </CardContent>
    </Card>

    <Card
     className={cn(
      "border print:border-none print:shadow-none gap-4",
      pdf && "shadow-none"
     )}>
     <CardHeader className="">
      <div className="flex w-full justify-between">
       <div>
        <CardTitle className="text-base">From</CardTitle>
        <CardDescription>Seller details</CardDescription>
       </div>
       <div className="p-1 border rounded-md">
        <Img
         src="/pallibangla-logo.png"
         alt="Palli Bangla"
         className="w-9 aspect-square"
         loading="eager"
         decoding="sync"
         priority
        />
       </div>
      </div>
     </CardHeader>
     <CardContent className="pt-0">
      <div className="space-y-1 text-sm">
       <P>Palli Bangla Food Products</P>
       <P>pallibangla1024@gmail.com</P>
       <P>+8801818117722</P>
      </div>
     </CardContent>
    </Card>
   </div>

   <Separator className="print:hidden" />

   {/* Items */}
   <Card
    className={cn(
     "border print:border-none print:shadow-none gap-2",
     pdf && "shadow-none"
    )}>
    <CardHeader className="">
     <CardTitle className="text-base">Order items</CardTitle>
    </CardHeader>
    <CardContent className="pt-0">
     {/* Your existing, already-styled table component */}
     <OrderTableView order={order} />
     {!!order.note && (
      <p className="text-sm mt-3">
       <b>Note:</b> {order.note}
      </p>
     )}
    </CardContent>
   </Card>

   {/* Notes */}
   <Card
    className={cn(
     "border print:border-none print:py-0 gap-2 print:shadow-none",
     pdf && "shadow-none"
    )}>
    <CardHeader className="">
     <CardTitle className="text-base">Thank you</CardTitle>
    </CardHeader>
    <CardContent className="pt-0 text-sm text-muted-foreground">
     <P>
      পল্লী বাংলা ফুড প্রোডাক্টস-এর প্রতি আপনার আস্থা ও ভালোবাসার জন্য আন্তরিক
      ধন্যবাদ।
     </P>
     <P>
      আপনার কেনা প্রতিটি পণ্যের সম্পূর্ণ লভ্যাংশ{" "}
      <b>&apos;বেওয়ারিশ চিকিৎসা ও পুনর্বাসন&apos;</b> কেন্দ্রের জন্য ব্যয় করা
      হয়।
     </P>
     <P>আপনার প্রতিটি কেনাকাটা হোক মানবতার কল্যাণে।</P>
     <P className="mt-2">
      ধন্যবাদান্তে....<b>মানবিক শওকত</b>
     </P>
    </CardContent>
   </Card>
   <div className="flex flex-col ml-auto items-center divide-y divide-black gap-1 mt-auto print-footer">
    <span className="px-2 text-sm uppercase pb-1">
     {((order.user?.first_name ?? "") + " " + (order.user?.last_name ?? ""))
      .trimStart()
      .trimEnd()}
    </span>
    <span className="text-sm">Created by</span>
   </div>
  </div>
 );
};

export default InvoiceDocument;
