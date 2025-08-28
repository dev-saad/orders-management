// app/orders/bulk-invoice/page.tsx
"use client";
import { getBulkOrdersById } from "@/lib/supabase/actions/server/orders";
import { cn } from "@/lib/utils";
import { Suspense, use } from "react";
import InvoiceDocument from "../../../../components/pages/orders/invoice/InvoiceDocument";

export default function BulkInvoicePage({
 searchParams,
}: {
 searchParams: Promise<{ ids?: string; print?: string }>;
}) {
 const { ids: paramIds, print } = use(searchParams);

 const ids = (paramIds ?? "").split(",").filter(Boolean);
 if (!ids.length) return null;
 const orders = use(getBulkOrdersById(ids));

 if (!searchParams) {
  return "Loading....";
 }

 return (
  <div id="invoice-root" className="bg-white text-black">
   {orders.map((order, i) => (
    <Suspense key={order.id}>
     <section
      className={cn(
       i === orders.length - 1 ? "break-after-auto" : "break-after-page"
      )}>
      <InvoiceDocument order={order} />
     </section>
    </Suspense>
   ))}
   {print === "1" && (
    <script
     dangerouslySetInnerHTML={{
      __html: `setTimeout(()=>window.print(),100);`,
     }}
    />
   )}
  </div>
 );
}
