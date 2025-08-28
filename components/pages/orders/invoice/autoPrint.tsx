// app/orders/[id]/invoice/auto-print.tsx
"use client";
import { useEffect } from "react";
export default function AutoPrint({ print }: { print?: boolean }) {
 useEffect(() => {
  if (!print) return;
  const t = setTimeout(() => window.print(), 100);
  return () => clearTimeout(t);
 }, [print]);
 return null;
}
