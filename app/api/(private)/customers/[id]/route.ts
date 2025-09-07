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
   .from("customers")
   .select("*")
   .eq("id", id)
   .single();

  if (error) throw new Error(error.message || "There is something wrong");

  return NextResponse.json(data);
 } catch (err) {
  const message =
   err instanceof Error ? err.message : "Failed to fetch customer";
  return NextResponse.json({ error: message }, { status: 400 });
 }
}
