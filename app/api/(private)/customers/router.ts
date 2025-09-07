import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const QuerySchema = z.object({
 searchTerm: z.string().optional().default(""),
 page: z.coerce.number().optional().default(1),
 pageSize: z.coerce.number().optional().default(40),
 // dateRange.from / .to are ISO strings or empty
 from: z.string().optional().default(""),
 to: z.string().optional().default(""),
});

export async function GET(req: Request) {
 try {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.parse({
   searchTerm: searchParams.get("searchTerm") ?? "",
   page: searchParams.get("page") ?? "1",
   pageSize: searchParams.get("pageSize") ?? "40",
   from: searchParams.get("from") ?? "",
   to: searchParams.get("to") ?? "",
  });

  const supabase = await createClient();

  const rawPage = Number(parsed.page);
  const rawPageSize = Number(parsed.pageSize);
  const noPaging = rawPage <= 0 || rawPageSize <= 0;

  const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
  const pageSizeN = noPaging
   ? 40
   : Math.max(1, Math.min(1000, rawPageSize || 40));

  const fromItem = (pageN - 1) * pageSizeN;
  const toItem = fromItem + pageSizeN - 1;

  let query = supabase
   .from("customers")
   .select("*", { count: "planned" })
   .order("created_at", { ascending: false, nullsFirst: false })
   .order("id", { ascending: false });

  const term = (parsed.searchTerm ?? "").trim();
  if (term.length > 0) {
   query = query.or(
    `name.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%,phone.ilike.%${term}%`
   );
  }

  if (parsed.from) {
   query = query.gte("created_at", new Date(parsed.from).toISOString());
  }
  if (parsed.to) {
   query = query.lte("created_at", new Date(parsed.to).toISOString());
  }

  if (!noPaging) {
   query = query.range(fromItem, toItem);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const total = typeof count === "number" ? count : data?.length ?? 0;
  const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

  return NextResponse.json({ rows: data ?? [], total, totalPages });
 } catch (err) {
  const message =
   err instanceof Error ? err.message : "Failed to fetch customers";
  return NextResponse.json({ error: message }, { status: 400 });
 }
}
