// app/api/customers/all/route.ts
import { customerData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const from = searchParams.get("dateFrom") ?? "";
  const to = searchParams.get("dateTo") ?? "";
  const toBeFetch = searchParams.get("data") ?? customerData;
  const user = searchParams.get("user") ?? "";

  // Pull whatever fields you normally use (swap "*" for your `customerData` if you have it)
  let query = supabase
   .from("customers")
   .select(toBeFetch)
   .order("name", { ascending: true });

  if (from) query = query.gte("created_at", new Date(from).toISOString());
  if (to) query = query.lte("created_at", new Date(to).toISOString());

  if (!!user) query = query.eq("user_id", user);

  const { data, error } = await query;

  if (error) {
   return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
 } catch (err) {
  const message =
   err instanceof Error ? err.message : "Failed to fetch customers";
  return NextResponse.json({ error: message }, { status: 500 });
 }
}
