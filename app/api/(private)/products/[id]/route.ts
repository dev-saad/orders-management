// app/api/products/[id]/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
 _req: Request,
 { params }: { params: Promise<{ id: string }> }
) {
 const supabase = await createClient();
 const { id } = await params;

 // main product with variants relation (flat rows)
 const { data: product, error: productError } = await supabase
  .from("products")
  .select("*, variants:product_variants(*)")
  .eq("id", id)
  .single();

 if (productError)
  return NextResponse.json({ error: productError.message }, { status: 500 });
 if (!product)
  return NextResponse.json({ error: "Not found" }, { status: 404 });

 // group variants by name (preserve old shape)
 const byName = (product.variants ?? []).reduce(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (acc: Record<string, any[]>, v) => {
   const k = v.name ?? "";
   (acc[k] ||= []).push(v);
   return acc;
  },
  {}
 );
 const variants = Object.entries(byName).map(([name, options]) => ({
  name,
  options,
 }));

 return NextResponse.json({ ...product, variants });
}
