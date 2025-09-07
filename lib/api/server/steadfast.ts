// lib/steadfast/createOrder.ts
"use server";

import { normalizePhone } from "../../utils";

type Primitive = string | number | boolean | null;

export type SteadfastOrderPayload = {
 invoice: string; // unique invoice/id
 recipient_name: string;
 recipient_phone: string;
 alternative_phone?: string;
 recipient_email?: string;
 recipient_address: string;
 cod_amount: number;
 note?: string;
 item_description?: string;
 total_lot?: number;
 delivery_type?: number; // 0 regular, 1 express (as per their docs/portal)
 // You can add district_id / thana_id / area_id here if your account requires it
};

export type SteadfastOrderResponse = {
 status: number; // 200 on success (even when HTTP is 200)
 message?: string;
 errors?: Record<string, Primitive | Primitive[]>;
 consignment?: {
  consignment_id: string | number;
  tracking_code: string;
  status: string;
  [k: string]: Primitive;
 };
};

/**
 * Create an order in Steadfast
 */
export async function createSteadfastOrder(
 payload: SteadfastOrderPayload
): Promise<SteadfastOrderResponse> {
 const body: SteadfastOrderPayload = {
  delivery_type: 0,
  ...payload,
  recipient_phone: normalizePhone(payload.recipient_phone),
  alternative_phone: payload.alternative_phone
   ? normalizePhone(payload.alternative_phone)
   : undefined,
 };

 const res = await fetch(`${process.env.STEADFAST_BASE_URL}/create_order`, {
  method: "POST",
  // NOTE: Steadfast expects these exact header keys & casing
  headers: {
   "Content-Type": "application/json",
   "Api-Key": `${process.env.STEADFAST_API_KEY}`,
   "Secret-Key": `${process.env.STEADFAST_SECRET_KEY}`,
  },
  body: JSON.stringify(body),
  // no cache for writes
  cache: "no-store",
 });

 // HTTP-layer error
 if (!res.ok) {
  const text = await res.text().catch(() => "");
  throw new Error(
   `Steadfast HTTP ${res.status}: ${res.statusText}${text ? ` — ${text}` : ""}`
  );
 }

 // App-layer shape
 const data = (await res.json()) as SteadfastOrderResponse;

 // Steadfast returns status !== 200 for logical errors but still HTTP 200
 if (data.status !== 200) {
  const msg =
   data.message ||
   (data.errors ? JSON.stringify(data.errors) : "Unknown API error");
  throw new Error(`Steadfast API Error: ${msg}`);
 }

 if (!!!data.consignment?.consignment_id) {
  throw new Error("Steadfast response missing consignment_id.");
 }

 return data;
}
