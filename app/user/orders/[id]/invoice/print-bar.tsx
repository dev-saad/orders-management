// app/orders/[id]/invoice/print-bar.tsx
"use client";

export default function PrintBar() {
 return (
  <div className="mb-4 flex items-center justify-end gap-2 print:hidden sticky top-20">
   <button
    onClick={() => window.print()}
    className="px-3 py-2 rounded-md border">
    Print / Save as PDF
   </button>
  </div>
 );
}
