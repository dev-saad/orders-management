// app/api/cities/route.ts
import { cities } from "@/lib/bdlocations";
import { NextRequest, NextResponse } from "next/server";
// Adjust the path if you place the data somewhere else:
export type City = { id: number; name: string };
export type CityApiStructured = { count: number; rows: City[] };
export const dynamic = "force-static";

function filterAndLimit(
 items: City[],
 q: string | null,
 limitParam: string | null
): City[] {
 let out = items;

 if (q && q.trim()) {
  const needle = q.trim().toLowerCase();
  out = out.filter((c) => c.name.toLowerCase().includes(needle));
 }

 const limit = Number(limitParam ?? 0);
 if (Number.isFinite(limit) && limit > 0) {
  out = out.slice(0, limit);
 }

 // Sort A→Z for stable results
 out = [...out].sort((a, b) => a.name.localeCompare(b.name));
 return out;
}

export async function GET(req: NextRequest) {
 const { searchParams } = new URL(req.url);
 const q = searchParams.get("q");
 const limit = searchParams.get("limit");

 const data = filterAndLimit(cities as City[], q, limit);
 return NextResponse.json(
  { count: data.length, rows: data },
  {
   // small client cache since this is static data
   headers: { "Cache-Control": "public, max-age=86400, immutable" },
  }
 );
}
