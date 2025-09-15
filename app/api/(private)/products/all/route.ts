// app/api/products/all/route.ts
import { productData } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { capitalize } from "@/lib/utils";
import { groupBy } from "lodash";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
 try {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);

  const from = searchParams.get("dateFrom") ?? "";
  const to = searchParams.get("dateTo") ?? "";
  const teBeFetch = searchParams.get("data") ?? productData;
  const user = searchParams.get("user") ?? "";

  let query = supabase
   .from("products")
   .select(teBeFetch)
   .order("name", { ascending: true });

  if (from) query = query.gte("created_at", new Date(from).toISOString());
  if (to) query = query.lte("created_at", new Date(to).toISOString());
  if (!!user) query = query.eq("user_id", user);

  const { data, error } = await query;

  if (error)
   return NextResponse.json({ error: error.message }, { status: 500 });

  const rows =
   (data ?? []).map((p) => {
    // @ts-expect-error something
    if (!!p.variants) {
     // @ts-expect-error something
     const grouped = groupBy(p.variants ?? [], (v) =>
      (v.name ?? "").toLowerCase()
     );
     const variants = Object.entries(grouped).map(([name, options]) => ({
      name: capitalize(name),
      options,
     }));
     // @ts-expect-error something
     return { ...p, variants };
    } else {
     return p;
    }
   }) ?? [];

  return NextResponse.json(rows);
 } catch (err) {
  const message =
   err instanceof Error ? err.message : "Failed to fetch products";
  return NextResponse.json({ error: message }, { status: 500 });
 }
}
