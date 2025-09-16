// app/api/customers/[id]/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
 _req: Request,
 { params }: { params: Promise<{ id: string }> }
) {
 try {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
   .from("profiles")
   .select("id, email, first_name, last_name")
   .eq("id", id)
   .single();

  if (error) throw error;
  return NextResponse.json(data);
 } catch (err) {
  return NextResponse.json(
   { error: err instanceof Error ? err.message : "Failed to fetch profile" },
   { status: 404 }
  );
 }
}
