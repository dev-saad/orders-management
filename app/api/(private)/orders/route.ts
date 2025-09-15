// app/api/orders/route.ts
import { ordersData } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { createClient } from "@/lib/supabase/server";
import { ORDER_INVOICE_RE, customFormatChecker } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const status = searchParams.get("status") as Status | null;
  const from = searchParams.get("dateFrom") ?? "";
  const to = searchParams.get("dateTo") ?? "";
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);
  const toBeFetch = searchParams.get("data") ?? ordersData;

  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging ? 40 : Math.max(1, Math.min(1000, pageSize || 40));

  // Build base query (without range)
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

   if (from) q = q.gte("created_at", new Date(from).toISOString());
   if (to) q = q.lte("created_at", new Date(to).toISOString());
   if (status) q = q.eq("status", status);

   return q;
  };

  // 1) Count first with a tiny range to avoid fetching a big payload
  const countRes = await buildBaseQuery().range(0, 0);
  if (countRes.error) throw countRes.error;

  const total =
   typeof countRes.count === "number"
    ? countRes.count
    : countRes.data?.length ?? 0;

  const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

  // Nothing to show at all
  if (total === 0) {
   return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
  }

  // 2) Decide which page range we should actually fetch
  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  // If requested page is out of range, fall back to first page
  const outOfRange = !noPaging && requestedFrom >= total && pageN > 1;
  const finalFrom = noPaging ? 0 : outOfRange ? 0 : requestedFrom;
  const finalTo = noPaging
   ? Math.max(0, total - 1)
   : outOfRange
   ? pageSizeN - 1
   : requestedTo;

  // 3) Fetch the actual rows for the (possibly clamped) page
  const dataRes = await buildBaseQuery().range(finalFrom, finalTo);
  if (dataRes.error) throw dataRes.error;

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
