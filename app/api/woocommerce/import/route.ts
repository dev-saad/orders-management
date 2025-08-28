// app/api/woocommerce/import/route.ts
import { createClient } from "@/lib/supabase/server";
import { wooFetch } from "@/lib/woocommerce/client";
import {
 wooToLocalProduct,
 wooVarToLocalVariants,
} from "@/lib/woocommerce/mappers";
import { WooProduct, WooVariation } from "@/lib/woocommerce/schemas";
import { NextRequest, NextResponse } from "next/server";

// ⬇️ IMPORTANT: use a server-only client with SERVICE ROLE (bypass RLS)

// ---- env sanity ----
const WOO_BASE_URL = process.env.WOO_BASE_URL;
const WOO_CONSUMER_KEY = process.env.WOO_CONSUMER_KEY;
const WOO_CONSUMER_SECRET = process.env.WOO_CONSUMER_SECRET;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY; // server-only
const IMPORT_USER_ID = process.env.IMPORT_USER_ID; // 👈 an existing auth.users.id (UUID)

export const dynamic = "force-dynamic";

function assertEnv() {
 const miss: string[] = [];
 if (!WOO_BASE_URL) miss.push("WOO_BASE_URL");
 if (!WOO_CONSUMER_KEY) miss.push("WOO_CONSUMER_KEY");
 if (!WOO_CONSUMER_SECRET) miss.push("WOO_CONSUMER_SECRET");
 if (!SUPABASE_URL) miss.push("NEXT_PUBLIC_SUPABASE_URL");
 if (!SUPABASE_SERVICE_ROLE_KEY) miss.push("SUPABASE_SERVICE_ROLE_KEY");
 if (!IMPORT_USER_ID) miss.push("IMPORT_USER_ID");
 if (miss.length) throw new Error(`Missing env: ${miss.join(", ")}`);
}

// Small helper to stringify unknown errors safely
function toErr(e: unknown) {
 if (e instanceof Error) return `${e.name}: ${e.message}\n${e.stack ?? ""}`;
 try {
  return JSON.stringify(e);
 } catch {
  return String(e);
 }
}

export async function GET() {
 try {
  assertEnv();
  return NextResponse.json({
   ok: true,
   hint: "POST here to import. You can test with ?perPage=3&page=1&dry=1",
  });
 } catch (e) {
  return NextResponse.json({ ok: false, error: toErr(e) }, { status: 500 });
 }
}

export async function POST(req: NextRequest) {
 try {
  assertEnv();
  const supabase = await createClient();

  // Query params for safe testing
  const { searchParams } = new URL(req.url);
  let page = Number(searchParams.get("page") ?? "1");
  const perPage = Math.min(
   Math.max(Number(searchParams.get("perPage") ?? "50"), 1),
   100
  );
  const status = searchParams.get("status") ?? "publish";
  const dryRun = searchParams.get("dry") === "1";

  let imported = 0;

  while (true) {
   // If Woo endpoint is slow/blocked, avoid hanging forever
   const list = await withTimeout(
    wooFetch<unknown[]>("/products", {
     search: { page, per_page: perPage, status },
    }),
    20000,
    `Timed out fetching Woo products (page=${page})`
   );

   if (!Array.isArray(list) || list.length === 0) break;

   for (const raw of list) {
    const p = WooProduct.parse(raw);
    const local = wooToLocalProduct(p);

    if (!dryRun) {
     // ⬇️ inject user_id to satisfy NOT NULL (your schema)
     const { data: upProd, error: upErr } = await supabase
      .from("products")
      .upsert(
       {
        ...local,
        // Ensure required columns exist on your table
        user_id: IMPORT_USER_ID,
        // If your table has NOT NULL constraints for these:
        buying_price: local.buying_price ?? 0,
        selling_price: local.selling_price ?? 0,
        packaging_cost: local.packaging_cost ?? 0,
        extra_cost: local.extra_cost ?? 0,
        in_stock: local.in_stock ?? 0,
        // IMPORTANT: make sure your table has wp_product_id (bigint)
        wp_product_id: p.id,
       },
       { onConflict: "wp_product_id" }
      )
      .select()
      .single();

     if (upErr) throw upErr;

     if (p.type === "variable") {
      const vars = await withTimeout(
       wooFetch<unknown[]>(`/products/${p.id}/variations`, {
        search: { per_page: 100 },
       }),
       20000,
       `Timed out fetching Woo variations for product ${p.id}`
      );
      const parsed = WooVariation.array().parse(vars);

      const locals = wooVarToLocalVariants(p, parsed).map((v) => ({
       ...v,
       product_id: upProd.id,
       // If nullable you can omit; if NOT NULL then pass user id
       user_id: IMPORT_USER_ID,
       // IMPORTANT: ensure your table has wp_variant_id (bigint)
       wp_variant_id: v.wp_variant_id,
      }));

      if (locals.length) {
       const { error: vErr } = await supabase
        .from("product_variants")
        .upsert(locals, { onConflict: "wp_variant_id" });
       if (vErr) throw vErr;
      }
     }
    }

    imported++;
   }

   if (list.length < perPage) break;
   page++;
  }

  return NextResponse.json({ ok: true, imported, dryRun });
 } catch (e) {
  console.error("[/api/woocommerce/import] Error:", e);
  return NextResponse.json({ ok: false, error: toErr(e) }, { status: 500 });
 }
}

/** Promise timeout guard */
function withTimeout<T>(
 p: Promise<T>,
 ms: number,
 label = "Timeout"
): Promise<T> {
 const ac = new AbortController();
 const t = setTimeout(() => ac.abort(label), ms);
 // wooFetch doesn’t accept signal; this is just a guard race:
 return Promise.race([
  p.finally(() => clearTimeout(t)),
  new Promise<T>((_, rej) => {
   setTimeout(() => rej(new Error(label)), ms);
  }),
 ]) as Promise<T>;
}
