// app/api/steadfast/webhook/route.ts
"use server";

import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

/**
 * What this file does:
 * 1) Verifies Authorization: Bearer <token> from Steadfast (doc says header is optional but present if auth required).
 * 2) Parses JSON payload for two notification types: "delivery_status" and "tracking_update".
 * 3) Maps Steadfast status to your enum: PROCESSING | DELIVERED | RETURNED | CANCELED.
 * 4) Updates your Supabase "orders" row by unique `invoice`.
 * 5) Replies with the exact success/error envelope that their doc shows.
 *
 * Doc reference (payload/headers/expected responses): Steadfast Webhook page/PDF. :contentReference[oaicite:1]{index=1}
 */

// --------- env & clients ----------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
// const STEADFAST_WEBHOOK_BEARER = process.env.STEADFAST_WEBHOOK_BEARER || ""; // set this to the same value you configure in Steadfast portal
const STEADFAST_WEBHOOK_BEARER = "1234567890"; // set this to the same value you configure in Steadfast portal

// Use service-role on the server to bypass RLS for system actions
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// --------- types & validation ----------
type InternalStatus = "PROCESSING" | "DELIVERED" | "RETURNED" | "CANCELED";

const DeliveryStatusSchema = z.object({
 notification_type: z.literal("delivery_status"),
 consignment_id: z.number(),
 invoice: z.string().min(1),
 cod_amount: z.number(),
 status: z.string(), // e.g., pending | delivered | partial_delivered | cancelled | unknown
 delivery_charge: z.number().optional(),
 tracking_message: z.string().optional(),
 updated_at: z.string(), // "YYYY-MM-DD HH:MM:SS"
});

const TrackingUpdateSchema = z.object({
 notification_type: z.literal("tracking_update"),
 consignment_id: z.number(),
 invoice: z.string().min(1),
 tracking_message: z.string(),
 updated_at: z.string(),
});

const WebhookSchema = z.union([DeliveryStatusSchema, TrackingUpdateSchema]);

// Map Steadfast string status to your enum
function mapSteadfastToInternal(status: string): InternalStatus {
 const s = status.toLowerCase();
 if (s === "delivered" || s === "partial_delivered") return "DELIVERED";
 if (s === "cancelled") return "CANCELED";
 if (s === "unknown") return "PROCESSING"; // treat unknown as non-final
 // pending / others
 return "PROCESSING";
}

// Optional: force dynamic (so this route never caches)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
 try {
  // 1) Verify Bearer token (as per their header section)
  // Header must look like: Authorization: Bearer {your_api_key}
  const auth = req.headers.get("authorization") || "";
  const [, token = ""] = auth.split("Bearer ");
  if (!STEADFAST_WEBHOOK_BEARER || token.trim() !== STEADFAST_WEBHOOK_BEARER) {
   return NextResponse.json(
    { status: "error", message: "Unauthorized webhook caller." },
    { status: 401 }
   );
  }

  // 2) Parse & validate body
  const json = await req.json().catch(() => ({}));
  const payload = WebhookSchema.parse(json);

  // 3) Handle by type
  if (payload.notification_type === "delivery_status") {
   // Map status and update your orders table
   const internal = mapSteadfastToInternal(payload.status);

   // You have a unique `invoice` column in orders; update by invoice.
   // Also, you *could* persist delivery_charge if useful.
   const { error } = await supabase
    .from("orders")
    .update({
     status: internal,
     // delivery_charge: payload.delivery_charge ?? undefined, // <- enable if you want to store it
    })
    .eq("invoice", payload.invoice);

   if (error) {
    return NextResponse.json(
     { status: "error", message: error.message },
     { status: 500 }
    );
   }

   return NextResponse.json({
    status: "success",
    message: "Webhook received successfully.",
   });
  }

  if (payload.notification_type === "tracking_update") {
   // Tracking-only update: you may store logs or append to a `tracking_logs` table.
   // We’ll just no-op and acknowledge so Steadfast doesn’t retry.
   return NextResponse.json({
    status: "success",
    message: "Webhook received successfully.",
   });
  }

  // Shouldn’t reach here due to Zod union, but keep a safe guard.
  return NextResponse.json(
   { status: "error", message: "Unsupported notification type." },
   { status: 400 }
  );
 } catch (err) {
  const message =
   err instanceof z.ZodError
    ? err.issues.map((i) => i.message).join("; ")
    : (err as Error).message;
  return NextResponse.json({ status: "error", message }, { status: 400 });
 }
}
