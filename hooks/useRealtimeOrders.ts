"use client";

import { supabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/types/database";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { useEffect, useMemo, useRef } from "react";

type OrdersRow = Database["public"]["Tables"]["orders"]["Row"];
type OrderItemsRow = Database["public"]["Tables"]["order_items"]["Row"];
type EventType = "INSERT" | "UPDATE" | "DELETE";

export type OrdersEvent =
 | {
    table: "orders";
    type: EventType;
    payload: RealtimePostgresChangesPayload<OrdersRow>;
   }
 | {
    table: "order_items";
    type: EventType;
    payload: RealtimePostgresChangesPayload<OrderItemsRow>;
   };

type Options = {
 /** filter example: only one customer */
 customerIdEq?: string | number;
 /** unique key per page/scope to avoid duplicate subs */
 channelKey?: string;
 /** toggle on/off */
 enabled?: boolean;
};

export function useRealtimeOrders(
 onEvent: (ev: OrdersEvent) => void,
 opts: Options = {}
) {
 const { customerIdEq, channelKey = "orders-live", enabled = true } = opts;
 const cb = useRef(onEvent);
 cb.current = onEvent;

 const ordersFilter = useMemo(
  () => (customerIdEq != null ? `customer_id=eq.${customerIdEq}` : undefined),
  [customerIdEq]
 );

 useEffect(() => {
  if (!enabled) return;

  const channel = supabase.channel(channelKey);

  channel
   .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "orders", filter: ordersFilter },
    (payload) => {
     cb.current({
      table: "orders",
      type: payload.eventType as EventType,
      // @ts-expect-error something
      payload,
     });
    }
   )
   .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "order_items" },
    (payload) => {
     cb.current({
      table: "order_items",
      type: payload.eventType as EventType,
      // @ts-expect-error something

      payload,
     });
    }
   )
   .subscribe();

  return () => {
   supabase.removeChannel(channel);
  };
 }, [enabled, channelKey, ordersFilter]);
}
