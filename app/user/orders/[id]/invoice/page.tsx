// app/orders/[id]/invoice/page.tsx
import { getOrderById } from "@/lib/supabase/actions/server/orders";
import { format } from "date-fns";
import PrintBar from "./print-bar";

// shadcn/ui
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// your existing table for items
import Img from "@/components/global/Image";
import OrderTableView from "@/components/pages/orders/OrderTableView";

const InvoicePage = async ({ params }: { params: Promise<{ id: string }> }) => {
 const { id } = await params;
 const order = await getOrderById(id);
 const printDate = format(new Date(order.created_at), "PPP");

 return (
  <div className="!px-0 print:!p-0">
   {/* Action bar (won’t print) */}
   <PrintBar />

   {/* Print container: only this renders on paper */}
   <div
    id="invoice-root"
    className="mx-auto max-w-[794px] print:max-w-none print:w-[210mm] bg-white text-black p-6 sm:p-8 rounded-lg shadow print:shadow-none print:p-0 print:rounded-none">
    {/* Top: Brand + Meta */}
    <Card className="border-0 shadow-none">
     <CardHeader className="p-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
       {/* Left: Brand / Logo space */}
       <div className="flex items-center gap-4">
        {/* Logo placeholder (replace with <Image /> later) */}
        <div className="p-2 border rounded-md">
         <Img
          src="/pallibangla-logo.png"
          alt="Palli Bangla"
          className="w-15 aspect-square"
         />
        </div>
        <div className="flex flex-col gap-1">
         <CardTitle>Invoice</CardTitle>
         <CardDescription>Date: {printDate}</CardDescription>
        </div>
       </div>

       {/* Right: Invoice No */}
       <div className="text-left sm:text-right">
        <p className="uppercase tracking-wide text-muted-foreground text-xs">
         Invoice No.
        </p>
        <p className="font-medium">{order.invoice}</p>
       </div>
      </div>
     </CardHeader>
    </Card>

    <Separator className="my-6 print:my-0" />

    {/* Parties */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
     <Card className="border">
      <CardHeader className="pb-2">
       <CardTitle className="text-base">Bill To</CardTitle>
       <CardDescription>Customer details</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
       <div className="space-y-1 text-sm">
        <p>{order.customer?.name || "Walk-in Customer"}</p>
        {order.customer?.phone && <p>Phone: {order.customer.phone}</p>}
        {(order.delivery_address || order.customer?.address) && (
         <p>{order.delivery_address || order.customer?.address}</p>
        )}
        {(order.delivery_city || order.customer?.city) && (
         <p>City: {order.delivery_city || order.customer?.city}</p>
        )}
       </div>
      </CardContent>
     </Card>

     <Card className="border">
      <CardHeader className="pb-2">
       <CardTitle className="text-base">From</CardTitle>
       <CardDescription>Seller details</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
       <div className="space-y-1 text-sm">
        <p>Palli Bangla Food Products</p>
        <p>pallibangla1024@gmail.com</p>
        <p>+8801818117722</p>
       </div>
      </CardContent>
     </Card>
    </div>

    <Separator className="my-6 print:my-3" />

    {/* Items */}
    <Card className="border">
     <CardHeader className="pb-2">
      <CardTitle className="text-base">Order items</CardTitle>
     </CardHeader>
     <CardContent className="pt-0">
      {/* Your existing, already-styled table component */}
      <OrderTableView order={order} />
     </CardContent>
    </Card>

    {/* Notes */}
    <div className="mt-6">
     <Card className="border">
      <CardHeader className="pb-2">
       <CardTitle className="text-base">Notes</CardTitle>
       <CardDescription>Additional information</CardDescription>
      </CardHeader>
      <CardContent className="pt-0 text-sm text-muted-foreground">
       <p>Thank you for your business.</p>
       <p>This is a computer generated invoice.</p>
      </CardContent>
     </Card>
    </div>
   </div>
  </div>
 );
};

export default InvoicePage;
