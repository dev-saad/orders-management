// app/api/woocommerce/webhook/route.ts
import {
 deleteWooCategoryById,
 deleteWooProductById,
 upsertWooCategoryById,
 upsertWooProductById,
} from "@/lib/api/server/woocommerce/syncOne";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SECRET = process.env.WOO_WEBHOOK_SECRET ?? "";

function verifyHmac(raw: string, sigHeader: string | null) {
 if (!SECRET || !sigHeader) return false;
 const digest = crypto
  .createHmac("sha256", SECRET)
  .update(raw, "utf8")
  .digest("base64");
 if (sigHeader.length !== digest.length) return false;
 return crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(digest));
}

export async function POST(req: NextRequest) {
 // 1) raw body is required for HMAC
 const raw = await req.text();

 // headers we use
 const topic = (req.headers.get("x-wc-webhook-topic") || "").toLowerCase();
 const resource = (
  req.headers.get("x-wc-webhook-resource") || ""
 ).toLowerCase();
 const resourceId = Number(req.headers.get("x-wc-webhook-resource-id") || 0);
 const sig = req.headers.get("x-wc-webhook-signature");

 // Unsigned test pings while saving a webhook
 const looksLikeTest =
  topic.startsWith("webhook") ||
  topic.includes("test") ||
  (!resource && !resourceId);

 if (!looksLikeTest) {
  if (!verifyHmac(raw, sig)) {
   return NextResponse.json(
    { ok: false, error: "invalid signature" },
    { status: 401 }
   );
  }
 }

 // 2) Try to parse payload to detect variation -> parent_id
 //    (This fixes the "Invalid ID." when Woo sends a variation id)
 let payload = null;
 try {
  payload = raw ? JSON.parse(raw) : null;
 } catch {
  payload = null; // keep going; we can still fall back to header
 }

 // Helper to choose the correct product id to sync
 const resolveTargetProductId = () => {
  // If payload looks like a product/variation object, prefer it
  if (
   payload &&
   typeof payload === "object" &&
   typeof payload.id === "number"
  ) {
   // Some systems send pure variations on product topics
   if (
    (payload.type === "variation" || payload.parent_id) &&
    typeof payload.parent_id === "number"
   ) {
    return Number(payload.parent_id); // parent product id
   }
   return Number(payload.id); // normal product id
  }
  // Fallback: header (might be product OR variation)
  return resourceId;
 };

 try {
  if (resource === "product") {
   if (
    topic === "product.created" ||
    topic === "product.updated" ||
    topic === "product.restored"
   ) {
    const targetId = resolveTargetProductId();

    // If header was a variation and body had no parent_id,
    // we still try with whatever we have; errors are caught below.
    await upsertWooProductById(targetId);

    return NextResponse.json({ ok: true, synced_product_id: targetId });
   }

   if (topic === "product.deleted") {
    // For deletes, the header id is enough (Woo sends the product id)
    await deleteWooProductById(resourceId);
    return NextResponse.json({ ok: true, deleted_wp_product_id: resourceId });
   }
  }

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

  // Allow test/unknown topics
  return NextResponse.json({ ok: true, topic, test: looksLikeTest });
 } catch (err) {
  // Keep Woo happy (2xx) but log the reason so you can inspect it in your dev console
  console.error(
   "Woo webhook error:",
   (err instanceof Error && err?.message) || err,
   {
    topic,
    resource,
    resourceId,
    payloadType: payload?.type,
    payloadId: payload?.id,
    parentId: payload?.parent_id,
   }
  );
  return NextResponse.json(
   { ok: false, error: String((err instanceof Error && err?.message) || err) },
   { status: 200 }
  );
 }
}
