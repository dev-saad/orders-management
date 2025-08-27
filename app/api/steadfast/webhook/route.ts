// app/api/steadfast/webhook/route.ts
"use server";

import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

/**
 * What this route does
 * - Receives POSTs from Steadfast (webhook).
 * - Verifies a shared secret header before doing anything.
 * - Parses payload (invoice / tracking / delivery_status).
 * - Maps Steadfast statuses to your enum: PROCESSING | DELIVERED | RETURNED | CANCELED.
 * - Updates the matching order in Supabase by invoice.
 *
 * Why each piece:
 * - Secret check: blocks random callers.
 * - Status map: Steadfast has many states; your enum is small.
 * - Update by `invoice`: your schema has a unique `invoice` column.
 */

// ---- Config (set these in .env) ----
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
// const STEADFAST_WEBHOOK_SECRET = process.env.STEADFAST_WEBHOOK_SECRET!; // your own shared secret
const STEADFAST_WEBHOOK_SECRET = "1234567890"; // your own shared secret

// Service-role client because webhooks run server-side and must bypass RLS for system updates
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Steadfast -> your enum
type InternalStatus = "PROCESSING" | "DELIVERED" | "RETURNED" | "CANCELED";

/**
 * Steadfast commonly uses values like:
 * pending, delivered_approval_pending, partial_delivered, cancelled, hold, delivered, unknown, etc.
 * We coerce these into your enum. Adjust if you want different behavior.
 */
function mapSteadfastToInternal(s?: string): InternalStatus {
 const v = String(s || "").toLowerCase();

 if (
  [
   "delivered",
   "delivered_approval_pending",
   "partial_delivered",
   "partial_delivered_approval_pending",
  ].includes(v)
 ) {
  return "DELIVERED";
 }
 if (["cancelled", "cancelled_approval_pending"].includes(v)) {
  return "CANCELED";
 }
 if (["returned", "return", "rto", "return_to_origin"].includes(v)) {
  return "RETURNED";
 }
 // pending, hold, in_review, unknown, anything else:
 return "PROCESSING";
}

// Minimal payload shape we care about. Different tenants send slightly different keys.
type SteadfastWebhook = {
 // any of these may come; we prefer invoice to find the order
 invoice?: string;
 consignment_id?: string | number;
 tracking_code?: string;
 delivery_status?: string; // e.g., "delivered", "cancelled", "pending", ...
 status?: string; // sometimes they use "status"
 // allow extra fields
 [k: string]: unknown;
};

export async function POST(req: NextRequest) {
 try {
  // ---- 1) Verify secret (Steadfast should send it in a header you configure) ----
  // Decide one header name and set the same in Steadfast portal “Webhook” setting
  const incomingSecret =
   req.headers.get("x-steadfast-secret") ||
   req.headers.get("secret-key") || // if they mirror API header casing
   req.headers.get("secret_key") ||
   "";

  if (
   !STEADFAST_WEBHOOK_SECRET ||
   !incomingSecret ||
   incomingSecret !== STEADFAST_WEBHOOK_SECRET
  ) {
   // Explain why: prevents spoofed calls
   return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401 }
   );
  }

  // ---- 2) Parse payload ----
  const payload = (await req.json()) as SteadfastWebhook;

  // Steadfast docs/examples (and their Laravel package) show “delivery_status” values.
  // If not present, sometimes they just send “status”.
  const steadyStatus = payload.delivery_status ?? payload.status ?? "pending";
  const internal = mapSteadfastToInternal(steadyStatus);

  // We need an identifier to find the order. Your DB has a unique `invoice` column.
  // Prefer invoice; if you later store consignment_id/tracking_code in your table, you can also match by those.
  const invoice = String(payload.invoice ?? "").trim();

  if (!invoice) {
   // If your webhook doesn’t send invoice, add columns to store consignment_id / tracking_code and match by those.
   // For now, we decline the update to avoid touching the wrong row.
   return NextResponse.json(
    { ok: false, error: "Missing invoice in payload" },
    { status: 400 }
   );
  }

  // ---- 3) Update Supabase ----
  const { error } = await supabase
   .from("orders")
   .update({ status: internal })
   .eq("invoice", invoice);

  if (error) {
   throw new Error(error.message);
  }

  // Optional: log the raw webhook for audit/debugging (create a table if you want)
  // await supabase.from("webhook_logs").insert({ source: "steadfast", payload });

  return NextResponse.json({ ok: true, invoice, status: internal });
 } catch (err) {
  console.error("Steadfast webhook error:", err);
  return NextResponse.json(
   { ok: false, error: (err as Error).message },
   { status: 500 }
  );
 }
}
