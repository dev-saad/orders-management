// app/api/customers/route.ts
import { customerData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/customers
 *
 * - Parallel count + data when safe (fast).
 * - Count-first when searching or deep offsets (safe).
 * - Defensive fallbacks to avoid expensive offset queries.
 */

const MAX_PAGE_SIZE = 200;
const SAFE_PARALLEL_OFFSET_LIMIT = 5000; // don't run speculative fetch for very deep offsets

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const fromRaw = (searchParams.get("dateFrom") ?? "").trim();
  const toRaw = (searchParams.get("dateTo") ?? "").trim();
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);

  // parse date filters once
  const parsedFrom = fromRaw ? new Date(fromRaw) : undefined;
  const parsedTo = toRaw ? new Date(toRaw) : undefined;
  const fromISO =
   parsedFrom && !Number.isNaN(parsedFrom.getTime())
    ? parsedFrom.toISOString()
    : "";
  const toISO =
   parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo.toISOString() : "";

  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging
   ? 40
   : Math.max(1, Math.min(MAX_PAGE_SIZE, pageSize || 40));

  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  const buildBaseQuery = () => {
   let q = supabase
    .from("customers")
    .select(customerData, { count: "estimated" })
    .order("created_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

   if (searchTerm.length > 0) {
    // search across several fields - ensure you have proper indexes (pg_trgm or a search_text column)
    q = q.or(
     `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,alternative_phone.ilike.%${searchTerm}%`
    );
   }

   if (fromISO) q = q.gte("created_at", fromISO);
   if (toISO) q = q.lte("created_at", toISO);

   return q;
  };

  // safe path: first get a cheap count, then fetch the right page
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

   return { rows: dataRes.data ?? [], total, totalPages };
  };

  const shouldUseSafePath =
   !!searchTerm || requestedFrom > SAFE_PARALLEL_OFFSET_LIMIT;

  if (shouldUseSafePath) {
   const res = await safeFetch();
   return NextResponse.json(res);
  }

  // fast path: try parallel count + tentative fetch
  const countQuery = buildBaseQuery().range(0, 0);
  const tentativeQuery = buildBaseQuery().range(requestedFrom, requestedTo);

  let countRes, tentativeDataRes;
  try {
   [countRes, tentativeDataRes] = await Promise.all([
    countQuery,
    tentativeQuery,
   ]);
  } catch (err) {
   console.log(err);
   // fallback to safe path on any speculative failure
   return NextResponse.json(await safeFetch());
  }

  if (countRes.error) throw countRes.error;
  if (tentativeDataRes.error) {
   // fallback if tentative query failed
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

  let dataRes = tentativeDataRes;
  if (!(finalFrom === requestedFrom && finalTo === requestedTo)) {
   const reFetch = await buildBaseQuery().range(finalFrom, finalTo);
   if (reFetch.error) throw reFetch.error;
   dataRes = reFetch;
  }

  return NextResponse.json({
   rows: dataRes.data ?? [],
   total,
   totalPages,
  });
 } catch (err) {
  return NextResponse.json(
   { error: err instanceof Error ? err.message : "Failed to fetch customers" },
   { status: 500 }
  );
 }
}
