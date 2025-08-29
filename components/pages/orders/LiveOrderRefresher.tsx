"use client";

import { useRealtimeOrders } from "@/hooks/useRealtimeOrders";
import { useRouter } from "next/navigation";
import { useRef } from "react";

/** Minimal listener: refresh SSR data when orders change */
export default function LiveOrdersRefresher({
 customerId,
}: {
 customerId?: string | number;
}) {
 const router = useRouter();
 const t = useRef<number | null>(null);

 useRealtimeOrders(
  () => {
   // debounce multiple events in a burst
   if (t.current) window.clearTimeout(t.current);
   t.current = window.setTimeout(() => router.refresh(), 120);
  },
  { customerIdEq: customerId, enabled: true }
 );

 return null;
}
