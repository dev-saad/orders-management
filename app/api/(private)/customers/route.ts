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
  const fromItem = (pageN - 1) * pageSizeN;
  const toItem = fromItem + pageSizeN - 1;

  let query = supabase
   .from("customers")
   .select(customerData, { count: "planned" })
   .order("created_at", { ascending: false, nullsFirst: false })
   .order("id", { ascending: false });

  if (searchTerm.length > 0) {
   query = query.or(
    `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,alternative_phone.ilike.%${searchTerm}%`
   );
  }

  if (from) query = query.gte("created_at", new Date(from).toISOString());
  if (to) query = query.lte("created_at", new Date(to).toISOString());

  if (!noPaging) query = query.range(fromItem, toItem);

  const { data, count, error } = await query;
  if (error) throw error;

  const total = typeof count === "number" ? count : data?.length ?? 0;
  const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

  // Optional: dev visibility
  // console.log("[/api/customers] ok", { total, totalPages });

  return NextResponse.json({ rows: data ?? [], total, totalPages });
 } catch (err) {
  return NextResponse.json(
   { error: err instanceof Error ? err.message : "Failed to fetch customers" },
   { status: 500 }
  );
 }
}
