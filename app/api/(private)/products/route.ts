// app/api/products/route.ts
import { productData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { capitalize, isUuid } from "@/lib/utils";
import { groupBy } from "lodash";
import { NextResponse } from "next/server";

/**
 * GET /api/products
 *
 * - Resolves optional category -> product IDs (same behaviour as before).
 * - Fast path: run COUNT + tentative data fetch in parallel when safe.
 * - Safe path: fetch COUNT first then fetch the correct clamped page (used for searches or deep offsets).
 * - Defensive fallback: if speculative path fails, fallback to safe path.
 */

const MAX_PAGE_SIZE = 200;
const SAFE_PARALLEL_OFFSET_LIMIT = 5000; // avoid speculative large-offset queries

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const dateFromRaw = (searchParams.get("dateFrom") ?? "").trim();
  const dateToRaw = (searchParams.get("dateTo") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();

  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);

  // parse dates once
  const parsedFrom = dateFromRaw ? new Date(dateFromRaw) : undefined;
  const parsedTo = dateToRaw ? new Date(dateToRaw) : undefined;
  const dateFrom =
   parsedFrom && !Number.isNaN(parsedFrom.getTime())
    ? parsedFrom.toISOString()
    : "";
  const dateTo =
   parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo.toISOString() : "";

  // paging
  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging
   ? 40
   : Math.max(1, Math.min(MAX_PAGE_SIZE, pageSize || 40));

  // 0) Resolve category -> productIdsToKeep if category given (preserve existing behaviour)
  let productIdsToKeep: string[] | null = null;
  if (category) {
   let categoryIdToFilter: string | null = null;

   if (isUuid(category)) {
    categoryIdToFilter = category;
   } else {
    const { data: catRow, error: catErr } = await supabase
     .from("categories")
     .select("id")
     .eq("slug", category)
     .single();

    if (catErr || !catRow) {
     // unknown category -> empty result set
     return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
    }
    categoryIdToFilter = catRow.id as string;
   }

   const { data: links, error: linkErr } = await supabase
    .from("product_categories")
    .select("product_id")
    .eq("category_id", categoryIdToFilter);

   if (linkErr) {
    return NextResponse.json({ error: linkErr.message }, { status: 500 });
   }

   const ids = (links ?? []).map((l) => l.product_id as string);
   if (ids.length === 0) {
    return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
   }
   productIdsToKeep = ids;
  }

  // helper to build base query (no range)
  const buildBaseQuery = () => {
   let q = supabase
    .from("products")
    .select(productData, { count: "estimated" })
    .order("product_code", { ascending: true });

   if (searchTerm) {
    q = q.or(
     `name.ilike.%${searchTerm}%,alternative_name.ilike.%${searchTerm}%`
    );
   }

   if (dateFrom) q = q.gte("created_at", dateFrom);
   if (dateTo) q = q.lte("created_at", dateTo);

   if (productIdsToKeep) {
    // .in accepts array; OK for moderate-sized category lists
    q = q.in("id", productIdsToKeep);
   }

   return q;
  };

  // compute requested window
  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  // safe fetch: count first, then fetch final clamped page
  const safeFetch = async () => {
   const countRes = await buildBaseQuery().range(0, 0);
   if (countRes.error) throw countRes.error;

   const total =
    typeof countRes.count === "number"
     ? countRes.count
     : countRes.data?.length ?? 0;
   if (total === 0) return { rows: [], total: 0, totalPages: 1 };

   const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));
   const outOfRange = !noPaging && requestedFrom >= total && pageN > 1;
   const finalFrom = noPaging ? 0 : outOfRange ? 0 : requestedFrom;
   const finalTo = noPaging
    ? Math.max(0, total - 1)
    : outOfRange
    ? pageSizeN - 1
    : requestedTo;

   const dataRes = await buildBaseQuery().range(finalFrom, finalTo);
   if (dataRes.error) throw dataRes.error;

   // map variants grouping as before
   const rows =
    (dataRes.data ?? []).map((p) => {
     const grouped = groupBy(p.variants ?? [], (v) =>
      (v.name ?? "").toLowerCase()
     );
     const variants = Object.entries(grouped).map(([name, options]) => ({
      name: capitalize(name),
      options,
     }));
     return { ...p, variants };
    }) ?? [];

   return { rows, total, totalPages };
  };

  const shouldUseSafePath =
   !!searchTerm || requestedFrom > SAFE_PARALLEL_OFFSET_LIMIT;

  if (shouldUseSafePath) {
   const res = await safeFetch();
   return NextResponse.json(res);
  }

  // fast path: attempt parallel count + tentative fetch
  const countQuery = buildBaseQuery().range(0, 0);
  const tentativeQuery = buildBaseQuery().range(requestedFrom, requestedTo);

  let countRes, tentativeDataRes;
  try {
   [countRes, tentativeDataRes] = await Promise.all([
    countQuery,
    tentativeQuery,
   ]);
  } catch (parallelErr) {
   // fallback to safe path on any speculative failure
   console.log(parallelErr);
   return NextResponse.json(await safeFetch());
  }

  if (countRes.error) throw countRes.error;
  if (tentativeDataRes.error) {
   // fallback if tentative fetch failed
   return NextResponse.json(await safeFetch());
  }

  const total =
   typeof countRes.count === "number"
    ? countRes.count
    : countRes.data?.length ?? 0;
  if (total === 0) {
   return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
  }

  const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));
  const outOfRange = !noPaging && requestedFrom >= total && pageN > 1;
  const finalFrom = noPaging ? 0 : outOfRange ? 0 : requestedFrom;
  const finalTo = noPaging
   ? Math.max(0, total - 1)
   : outOfRange
   ? pageSizeN - 1
   : requestedTo;

  // reuse tentative result if it matches final range, otherwise re-fetch
  let dataRes = tentativeDataRes;
  if (!(finalFrom === requestedFrom && finalTo === requestedTo)) {
   const reFetch = await buildBaseQuery().range(finalFrom, finalTo);
   if (reFetch.error) throw reFetch.error;
   dataRes = reFetch;
  }

  const rows =
   (dataRes.data ?? []).map((p) => {
    const grouped = groupBy(p.variants ?? [], (v) =>
     (v.name ?? "").toLowerCase()
    );
    const variants = Object.entries(grouped).map(([name, options]) => ({
     name: capitalize(name),
     options,
    }));
    return { ...p, variants };
   }) ?? [];

  return NextResponse.json({ rows, total, totalPages });
 } catch (err) {
  return NextResponse.json(
   { error: err instanceof Error ? err.message : "Failed to fetch products" },
   { status: 500 }
  );
 }
}
