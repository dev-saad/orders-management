// app/api/orders/route.ts
import { ordersData } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { createClient } from "@/lib/supabase/server";
import { ORDER_INVOICE_RE, customFormatChecker } from "@/lib/utils";
import { NextResponse } from "next/server";

/**
 * Safe & faster orders route
 *
 * Strategy:
 * - If searchTerm exists OR requested offset is large, fetch COUNT first (safe path).
 * - Otherwise run COUNT + data concurrently to reduce wall-clock time.
 * - If speculative parallel fetch fails, fall back to COUNT-first path.
 */

const MAX_PAGE_SIZE = 200;
const SAFE_PARALLEL_OFFSET_LIMIT = 5000; // offsets larger than this won't run speculative fetch

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const status = (searchParams.get("status") ?? null) as Status | null;
  const fromRaw = (searchParams.get("dateFrom") ?? "").trim();
  const toRaw = (searchParams.get("dateTo") ?? "").trim();
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);
  const toBeFetch = searchParams.get("data") ?? ordersData;

  // parse dates once
  const parsedFrom = fromRaw ? new Date(fromRaw) : undefined;
  const parsedTo = toRaw ? new Date(toRaw) : undefined;
  const fromISO =
   parsedFrom && !Number.isNaN(parsedFrom.getTime())
    ? parsedFrom.toISOString()
    : "";
  const toISO =
   parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo.toISOString() : "";

  // pagination sanity & caps
  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging
   ? 40
   : Math.max(1, Math.min(MAX_PAGE_SIZE, pageSize || 40));

  // compute requested offsets
  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  const buildBaseQuery = () => {
   let q = supabase
    .from("orders")
    .select(toBeFetch, { count: "estimated" })
    .order("invoice", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

   if (searchTerm.length > 0) {
    if (customFormatChecker(ORDER_INVOICE_RE, searchTerm)) {
     q = q.eq("invoice", searchTerm.toUpperCase());
    } else {
     q = q.or(
      `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`,
      { referencedTable: "customers" }
     );
    }
   }

   if (fromISO) q = q.gte("created_at", fromISO);
   if (toISO) q = q.lte("created_at", toISO);
   if (status) q = q.eq("status", status);

   return q;
  };

  // Decide whether it's safe to run the parallel speculative fetch:
  const shouldUseSafePath =
   !!searchTerm || requestedFrom > SAFE_PARALLEL_OFFSET_LIMIT;

  // SAFE PATH: get count first, then fetch the final page (recommended for searches and deep offsets)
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

  if (shouldUseSafePath) {
   // search or deep offset — do safe path
   const res = await safeFetch();
   return NextResponse.json(res);
  }

  // FAST PATH: attempt to run count + tentative data fetch in parallel
  const countQuery = buildBaseQuery().range(0, 0);
  const tentativeQuery = buildBaseQuery().range(requestedFrom, requestedTo);

  let countRes, tentativeDataRes;
  try {
   [countRes, tentativeDataRes] = await Promise.all([
    countQuery,
    tentativeQuery,
   ]);
  } catch (parallelErr) {
   console.log(parallelErr);
   // Something went wrong with the speculative fetch (maybe DB timeout for large OFFSET).
   // Fallback to safe path to recover gracefully.
   return NextResponse.json(await safeFetch());
  }

  if (countRes.error) throw countRes.error;
  if (tentativeDataRes.error) {
   // fallback to safe path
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

  // If the tentative fetch matches the final range, reuse result. Otherwise refetch final range.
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
   {
    error: err instanceof Error ? err.message : "Failed to fetch orders",
   },
   { status: 500 }
  );
 }
}
