import {
 deleteWooCategoryById,
 deleteWooProductById,
 upsertWooCategoryById,
 upsertWooProductById,
} from "@/lib/server/woocommerce/syncOne";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

// Important for raw body
export const dynamic = "force-dynamic";

const SECRET = process.env.WOO_WEBHOOK_SECRET ?? "";

// Verify Woo HMAC (X-WC-Webhook-Signature, base64 of HMAC-SHA256 over raw body)
function verify(req: NextRequest, raw: string) {
 if (!SECRET) return false;
 const sig = req.headers.get("x-wc-webhook-signature") || "";
 if (!sig) return false;
 const hmac = crypto
  .createHmac("sha256", SECRET)
  .update(raw, "utf8")
  .digest("base64");
 try {
  // timingSafeEqual requires same length
  if (sig.length !== hmac.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(hmac));
 } catch {
  return false;
 }
}

export async function POST(req: NextRequest) {
 // 1) Read raw body (must be text to keep bytes exact)
 const raw = await req.text();

 if (!verify(req, raw)) {
  return NextResponse.json(
   { ok: false, error: "invalid signature" },
   { status: 401 }
  );
 }

 // 2) Headers Woo sends that we care about
 const topic = (req.headers.get("x-wc-webhook-topic") || "").toLowerCase(); // e.g., "product.updated"
 const resourceId = Number(req.headers.get("x-wc-webhook-resource-id") || 0); // Woo product/category ID
 const resource = (
  req.headers.get("x-wc-webhook-resource") || ""
 ).toLowerCase(); // "product", "product_category", ...

 if (!resourceId || !resource) {
  // No-op but 200 so Woo doesn’t retry forever
  return NextResponse.json({ ok: true, skipped: true });
 }

 try {
  // 3) Route by resource + topic
  // --- Products (also covers variations & category changes because Woo triggers product.updated) ---
  if (resource === "product") {
   if (
    topic === "product.created" ||
    topic === "product.updated" ||
    topic === "product.restored"
   ) {
    await upsertWooProductById(resourceId);
    return NextResponse.json({ ok: true });
   }
   if (topic === "product.deleted") {
    await deleteWooProductById(resourceId);
    return NextResponse.json({ ok: true });
   }
  }

  // --- Categories (optional but nice to have if you also add category.* webhooks) ---
  if (resource === "product_category") {
   if (
    topic === "product.category.created" ||
    topic === "product.category.updated"
   ) {
    await upsertWooCategoryById(resourceId);
    return NextResponse.json({ ok: true });
   }
   if (topic === "product.category.deleted") {
    await deleteWooCategoryById(resourceId);
    return NextResponse.json({ ok: true });
   }
  }

  // Unknown/unused topics → OK so Woo doesn’t retry
  return NextResponse.json({ ok: true, ignored: { topic, resource } });
 } catch (err) {
  // Logable error; respond 200 so Woo doesn’t hammer you if this is a transient DB issue.
  console.error(
   "Woo webhook error:",
   (err instanceof Error && err?.message) || err
  );
  return NextResponse.json(
   { ok: false, error: String((err instanceof Error && err?.message) || err) },
   { status: 200 }
  );
 }
}
