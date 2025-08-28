// app/orders/bulk-invoice/page.tsx
import { getBulkOrdersById } from "@/lib/supabase/actions/server/orders";
import { cn } from "@/lib/utils";
import { Suspense } from "react";
import InvoiceDocument from "../../../../components/pages/orders/invoice/InvoiceDocument";

export default async function BulkInvoicePage({
 searchParams,
}: {
 searchParams: Promise<{ ids?: string; print?: string }>;
}) {
 const { ids: paramIds, print } = await searchParams;

 const ids = (paramIds ?? "").split(",").filter(Boolean);
 if (!ids.length) return null;
 const orders = await getBulkOrdersById(ids);

 if (!searchParams) {
  return "Loading....";
 }

 return (
  <Suspense>
   <div id="invoice-root" className="bg-white text-black">
    {orders.map((order, i) => (
     <section
      key={order.id}
      className={cn(
       i === orders.length - 1 ? "break-after-auto" : "break-after-page"
      )}>
      <InvoiceDocument order={order} />
     </section>
    ))}
    {print === "1" && (
     <script
      dangerouslySetInnerHTML={{
       __html: `setTimeout(()=>window.print(),100);`,
      }}
     />
    )}
   </div>
  </Suspense>
 );
}
