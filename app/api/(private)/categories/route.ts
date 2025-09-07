// app/api/categories/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
 const supabase = await createClient();
 const { data, error } = await supabase.from("categories").select("id, name");

 if (error) {
  return NextResponse.json(
   { error: error.message ?? "Failed to fetch categories" },
   { status: 500 }
  );
 }

 return NextResponse.json(data ?? []);
}
