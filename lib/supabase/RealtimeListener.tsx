// components/RealtimeListener.tsx
"use client";

import { useEffect } from "react";
import { createClient } from "./client";

const supabase = createClient();

const tables = ["customers", "products", "orders", "order_items"];

export function RealtimeListener() {
 useEffect(() => {
  const channel = supabase.channel("global-realtime");

  tables.forEach((table) => {
   channel.on(
    "postgres_changes",
    {
     event: "*", // listen for all events: INSERT, UPDATE, DELETE
     schema: "public",
     table,
    },
    (payload) => {
     console.log(`🔁 ${payload.eventType} in ${table}:`, payload);
     // You can dispatch to a store or trigger a re-fetch here
    }
   );
  });

  channel.subscribe();

  return () => {
   channel.unsubscribe();
  };
 }, []);

 return null; // no UI
}
