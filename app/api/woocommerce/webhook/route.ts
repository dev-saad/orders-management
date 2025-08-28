// app/api/woocommerce/webhook/route.ts
import { createClient } from "@/lib/supabase/server";
import { wooFetch } from "@/lib/woocommerce/client";
import {
 wooToLocalProduct,
 wooVarToLocalVariants,
} from "@/lib/woocommerce/mappers";
import { WooProduct, WooVariation } from "@/lib/woocommerce/schemas";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

/**
 * What this file does
 * - Verifies WooCommerce webhook HMAC using your manual "Secret" from the Woo Webhook screen.
 * - Switches by topic (created/updated/deleted/restored).
 * - On create/update/restored: fetches full product (+ variations when variable) and upserts into Supabase.
 * - On delete: removes local rows by wp_product_id (no fetch, Woo has already deleted it).
 *
 * How it works
 * - Woo sends: X-WC-Webhook-Signature (base64 HMAC-SHA256 of raw body using your Secret)
 * - We recompute HMAC on raw body and compare.
 */

const secret = process.env.WOO_WEBHOOK_SECRET || "";
export const dynamic = "force-dynamic";

function safeVerify(signatureBase64: string | null, rawBody: string): boolean {
 if (!secret) return false;
 if (!signatureBase64) return false;

 const expected = crypto
  .createHmac("sha256", secret)
  .update(rawBody, "utf8")
  .digest("base64");

 // timingSafeEqual requires equal-length buffers
 const a = Buffer.from(signatureBase64);
 const b = Buffer.from(expected);
 if (a.length !== b.length) return false;

 return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
 const body = await req.text(); // raw body required for HMAC
 const sig = req.headers.get("x-wc-webhook-signature");
 const topic = (req.headers.get("x-wc-webhook-topic") || "").toLowerCase();
 const resourceId = req.headers.get("x-wc-webhook-resource-id") || "";
 const supabase = await createClient();

 // 1) Verify signature (required in prod)
 const isValid = safeVerify(sig, body);

 if (!isValid) {
  // In dev you may want to see the headers/body once. Keep disabled in prod.
  if (process.env.NODE_ENV !== "production") {
   console.warn(
    "[Woo webhook] Signature invalid (check 'Secret' in Woo & WOO_WEBHOOK_SECRET in env).",
    { topic, resourceId }
   );
  }
  return NextResponse.json({ error: "invalid signature" }, { status: 401 });
 }

 // 2) Route by topic
 // Topics look like: "product.created", "product.updated", "product.deleted", "product.restored"
 if (!resourceId) {
  // Some non-product events set no resource id; we ignore quietly.
  return NextResponse.json({ ok: true });
 }

 try {
  if (topic.endsWith("deleted")) {
   // After delete, /products/{id} returns 404, so delete locally by wp_product_id.
   const { error: delVarErr } = await supabase
    .from("product_variants")
    .delete()
    .eq("wp_variant_id", Number(resourceId)); // just in case any variants carry the same id (usually different)

   if (delVarErr) throw delVarErr;

   // delete product by wp_product_id
   const { error: delProdErr } = await supabase
    .from("products")
    .delete()
    .eq("wp_product_id", Number(resourceId));

   if (delProdErr) throw delProdErr;

   return NextResponse.json({ ok: true, action: "deleted" });
  }

  // For created / updated / restored → fetch the latest snapshot from Woo
  const raw = await wooFetch<unknown>(`/products/${resourceId}`);
  const p = WooProduct.parse(raw);

  if (p.type === "variable") {
   // fetch variations
   const varsRaw = await wooFetch<unknown[]>(`/products/${p.id}/variations`, {
    search: { per_page: 100 },
   });
   const vars = WooVariation.array().parse(varsRaw);

   // upsert product
   const local = wooToLocalProduct(p);
   const { data: prod, error: upErr } = await supabase
    .from("products")
    .upsert(local, { onConflict: "wp_product_id" })
    .select()
    .single();
   if (upErr) throw upErr;

   // upsert variants
   const locals = wooVarToLocalVariants(p, vars).map((v) => ({
    ...v,
    product_id: prod.id,
   }));
   if (locals.length) {
    const { error: vErr } = await supabase
     .from("product_variants")
     .upsert(locals, { onConflict: "wp_variant_id" });
    if (vErr) throw vErr;
   }
  } else {
   // simple product
   const local = wooToLocalProduct(p);
   const { error } = await supabase
    .from("products")
    .upsert(local, { onConflict: "wp_product_id" });
   if (error) throw error;

   // Optional: if your product previously had variants locally, you could clear them here.
   // await supabase.from("product_variants").delete().eq("product_id", <local id>);
  }

  return NextResponse.json({ ok: true, action: topic || "synced" });
 } catch (err) {
  console.error("[Woo webhook] sync error", { topic, resourceId, err });
  return NextResponse.json(
   { error: err instanceof Error ? err.message : "sync failed" },
   { status: 500 }
  );
 }
}
