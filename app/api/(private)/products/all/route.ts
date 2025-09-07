// app/api/products/all/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const groupBy = <T, K extends string | number | symbol>(
 arr: T[],
 keyFn: (x: T) => K
) =>
 arr.reduce((acc, cur) => {
  const k = keyFn(cur);
  (acc[k] ||= []).push(cur);
  return acc;
 }, {} as Record<K, T[]>);

const capitalize = (s?: string) =>
 (s ?? "").charAt(0).toUpperCase() + (s ?? "").slice(1);

export async function GET() {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("products")
  .select("*, variants:product_variants(*)")
  .order("name", { ascending: true });

 if (error) return NextResponse.json({ error: error.message }, { status: 500 });

 const rows =
  (data ?? []).map((p) => {
   const grouped = groupBy(p.variants ?? [], (v) =>
    (v.name ?? "").toLowerCase()
   );
   const variants = Object.entries(grouped).map(([name, options]) => ({
    name: capitalize(name),
    options,
   }));
   return { ...p, variants };
  }) ?? [];

 return NextResponse.json(rows);
}
