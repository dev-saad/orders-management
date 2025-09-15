// app/api/orders/all/route.ts
import { ordersData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  // keep date filters (ISO strings or empty)
  const from = searchParams.get("dateFrom") ?? "";
  const to = searchParams.get("dateTo") ?? "";
  const teBeFetch = searchParams.get("data") ?? ordersData;
  const user = searchParams.get("user") ?? "";

  // base query (no pagination)
  let query = supabase
   .from("orders")
   .select(teBeFetch)
   .order("invoice", { ascending: false, nullsFirst: false })
   .order("id", { ascending: false });

  // apply date bounds if provided
  if (from) query = query.gte("created_at", new Date(from).toISOString());
  if (to) query = query.lte("created_at", new Date(to).toISOString());
  if (!!user) query = query.eq("user_id", user);

  const { data, error } = await query;

  if (error) {
   return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // return full list (no count/totalPages, same as products/all)
  return NextResponse.json(data ?? []);
 } catch (err) {
  const message = err instanceof Error ? err.message : "Failed to fetch orders";
  return NextResponse.json({ error: message }, { status: 500 });
 }
}
