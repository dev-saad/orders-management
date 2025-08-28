// app/orders/[id]/invoice/print-bar.tsx
"use client";

import { Button } from "@/components/ui/button";

export default function PrintBar() {
 return (
  <div className="mb-4 flex items-center justify-end gap-2 print:hidden sticky top-20">
   <Button onClick={() => print()} variant="outline">
    Print / Save as PDF
   </Button>
  </div>
 );
}
