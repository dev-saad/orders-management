// app/orders/[id]/invoice/page.tsx
import { getOrderById } from "@/lib/supabase/actions/server/orders";

// shadcn/ui

// your existing table for items
import AutoPrint from "@/components/pages/orders/invoice/autoPrint";
import InvoiceDocument from "@/components/pages/orders/invoice/InvoiceDocument";
import PrintBar from "@/components/pages/orders/invoice/printBar";
import { Suspense } from "react";

const InvoicePage = async ({
 params,
 searchParams,
}: {
 params: Promise<{ id: string }>;
 searchParams: Promise<{ print: string }>;
}) => {
 const { id } = await params;
 const order = await getOrderById(id);
 const { print } = await searchParams;
 const shouldPrint = print === "1";

 return (
  <Suspense>
   <div className="!px-0 print:!p-0">
    <PrintBar />
    <div id="invoice-root">
     <AutoPrint print={!!shouldPrint} />
     <InvoiceDocument order={order} />
    </div>
   </div>
  </Suspense>
 );
};

export default InvoicePage;
