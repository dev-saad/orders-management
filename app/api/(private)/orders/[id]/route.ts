// app/api/orders/[id]/route.ts
import { ordersData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
 _req: Request,
 { params }: { params: Promise<{ id: string }> }
) {
 try {
  const supabase = await createClient();
  const { id } = await params;

  const { data, error } = await supabase
   .from("orders")
   .select(ordersData)
   .eq("id", id)
   .single();

  if (error) throw error;

  return NextResponse.json(data);
 } catch (err) {
  return NextResponse.json(
   { error: err instanceof Error && (err?.message ?? "Failed to fetch order") },
   { status: 500 }
  );
 }
}
