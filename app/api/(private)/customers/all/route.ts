// app/api/customers/all/route.ts
import { customerData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
 try {
  const supabase = await createClient();

  // Pull whatever fields you normally use (swap "*" for your `customerData` if you have it)
  const { data, error } = await supabase
   .from("customers")
   .select(customerData)
   .order("name", { ascending: true });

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
