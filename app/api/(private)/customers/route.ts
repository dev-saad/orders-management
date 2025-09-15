// app/api/customers/route.ts
import { customerData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const from = searchParams.get("dateFrom") ?? "";
  const to = searchParams.get("dateTo") ?? "";
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);

  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging ? 40 : Math.max(1, Math.min(1000, pageSize || 40));

  // Build base query (without range) — mirrors orders route
  const buildBaseQuery = () => {
   let q = supabase
    .from("customers")
    .select(customerData, { count: "estimated" })
    .order("created_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

   if (searchTerm.length > 0) {
    q = q.or(
     `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,alternative_phone.ilike.%${searchTerm}%`
    );
   }

   if (from) q = q.gte("created_at", new Date(from).toISOString());
   if (to) q = q.lte("created_at", new Date(to).toISOString());

   return q;
  };

  // 1) Count first with a minimal range to get total quickly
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

  // 2) Compute requested window, clamp if out of range
  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  const outOfRange = !noPaging && requestedFrom >= total && pageN > 1;

  const finalFrom = noPaging ? 0 : outOfRange ? 0 : requestedFrom;
  const finalTo = noPaging
   ? Math.max(0, total - 1)
   : outOfRange
   ? pageSizeN - 1
   : requestedTo;

  // 3) Fetch rows for the final window
  const dataRes = await buildBaseQuery().range(finalFrom, finalTo);
  if (dataRes.error) throw dataRes.error;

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
