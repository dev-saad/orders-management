// app/api/products/route.ts
import { createClient } from "@/lib/supabase/server"; // your server client
import { isUuid } from "@/lib/utils"; // or bring your own checker
import { NextResponse } from "next/server";

// lightweight helpers (avoid importing big util files)
const groupBy = <T, K extends string | number | symbol>(
 arr: T[],
 keyFn: (x: T) => K
) =>
 arr.reduce((acc, cur) => {
  const k = keyFn(cur);
  (acc[k] ||= []).push(cur);
  return acc;
 }, {} as Record<K, T[]>);

const capitalize = (s?: string) =>
 (s ?? "").charAt(0).toUpperCase() + (s ?? "").slice(1);

// GET /api/products?page=&pageSize=&search=&dateFrom=&dateTo=&category=
export async function GET(req: Request) {
 const supabase = await createClient();
 const { searchParams } = new URL(req.url);

 const rawPage = Number(searchParams.get("page") ?? "1");
 const rawPageSize = Number(searchParams.get("pageSize") ?? "40");
 const searchTerm = (searchParams.get("search") ?? "").trim();
 const dateFrom = searchParams.get("dateFrom") ?? "";
 const dateTo = searchParams.get("dateTo") ?? "";
 const category = (searchParams.get("category") ?? "").trim();

 // no paging if <= 0 (matches your existing behavior)
 const noPaging = rawPage <= 0 || rawPageSize <= 0;
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 40
  : Math.max(1, Math.min(1000, rawPageSize || 40));
 const fromItem = (pageN - 1) * pageSizeN;
 const toItem = fromItem + pageSizeN - 1;

 // 0) resolve category → UUID
 let categoryIdToFilter: string | null = null;
 if (category) {
  if (isUuid(category)) {
   categoryIdToFilter = category;
  } else {
   const { data: catRow, error: catErr } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", category)
    .single();
   if (catErr || !catRow) {
    return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
   }
   categoryIdToFilter = catRow.id as string;
  }
 }

 // 1) category → product ids
 let productIdsToKeep: string[] | null = null;
 if (categoryIdToFilter) {
  const { data: links, error: linkErr } = await supabase
   .from("product_categories")
   .select("product_id")
   .eq("category_id", categoryIdToFilter);
  if (linkErr)
   return NextResponse.json({ error: linkErr.message }, { status: 500 });

  const ids = (links ?? []).map((l) => l.product_id as string);
  if (ids.length === 0) {
   return NextResponse.json({ rows: [], total: 0, totalPages: 1 });
  }
  productIdsToKeep = ids;
 }

 // 2) base products query (+ relation for variants)
 let query = supabase
  .from("products")
  .select("*, variants:product_variants(*)", { count: "planned" })
  .order("product_code", { ascending: true });

 // search
 if (searchTerm) {
  // if you have PRODUCT_CODE_RE/customFormatChecker, use them here;
  // else keep simple name/alt search:
  query = query.or(
   `name.ilike.%${searchTerm}%,alternative_name.ilike.%${searchTerm}%`
  );
 }

 // date filters
 if (dateFrom)
  query = query.gte("created_at", new Date(dateFrom).toISOString());
 if (dateTo) query = query.lte("created_at", new Date(dateTo).toISOString());

 // category IN filter
 if (productIdsToKeep) query = query.in("id", productIdsToKeep);

 // paging window
 if (!noPaging) query = query.range(fromItem, toItem);

 const { data, count, error } = await query;
 if (error) return NextResponse.json({ error: error.message }, { status: 500 });

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 // variants grouping (keep your old shape)
 const rows =
  (data ?? []).map((p) => {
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
}
