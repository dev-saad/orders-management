// app/api/products/route.ts
import { productData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { capitalize, isUuid } from "@/lib/utils";
import { groupBy } from "lodash";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const searchTerm = (searchParams.get("searchTerm") ?? "").trim();
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";
  const category = (searchParams.get("category") ?? "").trim();

  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 40);

  // Paging math (same pattern as /orders)
  const noPaging = page <= 0 || pageSize <= 0;
  const pageN = noPaging ? 1 : Math.max(1, page || 1);
  const pageSizeN = noPaging ? 40 : Math.max(1, Math.min(1000, pageSize || 40));

  // 0) Resolve category → UUID (if provided)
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
     // Unknown category → empty result set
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

  // Helper to build the base query (no range here)
  const buildBaseQuery = () => {
   let q = supabase
    .from("products")
    .select(productData, { count: "estimated" })
    .order("product_code", { ascending: true });

   // Text search
   if (searchTerm) {
    q = q.or(
     `name.ilike.%${searchTerm}%,alternative_name.ilike.%${searchTerm}%`
    );
   }

   // Date filters
   if (dateFrom) q = q.gte("created_at", new Date(dateFrom).toISOString());
   if (dateTo) q = q.lte("created_at", new Date(dateTo).toISOString());

   // Category IN filter
   if (productIdsToKeep) q = q.in("id", productIdsToKeep);

   return q;
  };

  // 1) Get total via tiny range; avoids large payloads & matches /orders pattern
  const countRes = await buildBaseQuery().range(0, 0);
  if (countRes.error) throw countRes.error;

  const total =
   typeof countRes.count === "number"
    ? countRes.count
    : countRes.data?.length ?? 0;
  const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

  // Short-circuit: nothing to show at all
  if (total === 0) {
   return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
  }

  // 2) Decide safe page range (clamp to page 1 if out-of-range)
  const requestedFrom = (pageN - 1) * pageSizeN;
  const requestedTo = requestedFrom + pageSizeN - 1;

  const outOfRange = !noPaging && requestedFrom >= total && pageN > 1;
  const finalFrom = noPaging ? 0 : outOfRange ? 0 : requestedFrom;
  const finalTo = noPaging
   ? Math.max(0, total - 1)
   : outOfRange
   ? pageSizeN - 1
   : requestedTo;

  // 3) Fetch rows for the safe range
  const dataRes = await buildBaseQuery().range(finalFrom, finalTo);
  if (dataRes.error) throw dataRes.error;

  // 4) Keep your variants shape (grouped by name)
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
