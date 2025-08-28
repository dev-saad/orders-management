// app/api/cities/[cityId]/areas/route.ts
import { areas, cities } from "@/lib/bdlocations";
import { NextRequest, NextResponse } from "next/server";

export type Area = { id: number; name: string; cityId: number };
type City = { id: number; name: string };

export type CityAreaApiStructured = {
 city: City;
 count: number;
 rows: Area[];
};

export const dynamic = "force-static";

function asCityId(input: string | string[]): number | null {
 const val = Array.isArray(input) ? input[0] : input;
 const n = Number(val);
 return Number.isFinite(n) ? n : null;
}

function filterAndLimit(
 items: Area[],
 q: string | null,
 limitParam: string | null
): Area[] {
 let out = items;

 if (q && q.trim()) {
  const needle = q.trim().toLowerCase();
  out = out.filter((a) => a.name.toLowerCase().includes(needle));
 }

 const limit = Number(limitParam ?? 0);
 if (Number.isFinite(limit) && limit > 0) {
  out = out.slice(0, limit);
 }

 // Sort A→Z
 out = [...out].sort((a, b) => a.name.localeCompare(b.name));
 return out;
}

export async function GET(
 req: NextRequest,
 { params }: { params: Promise<{ cityId: string }> }
) {
 const { cityId: cityIdParam } = await params;
 const { searchParams } = new URL(req.url);
 const q = searchParams.get("q");
 const limit = searchParams.get("limit");

 const cityId = asCityId(cityIdParam);
 if (cityId === null) {
  return NextResponse.json(
   { error: "Invalid cityId. Must be a number." },
   { status: 400 }
  );
 }

 // Optional: verify city exists (nice error messages)
 const city = (cities as City[]).find((c) => c.id === cityId);
 if (!city) {
  return NextResponse.json(
   { error: `City with id ${cityId} not found.` },
   { status: 404 }
  );
 }

 const list = (areas as Area[]).filter((a) => a.cityId === cityId);
 const data = filterAndLimit(list, q, limit);

 return NextResponse.json(
  {
   city: { id: city.id, name: city.name },
   count: data.length,
   rows: data,
  },
  {
   headers: { "Cache-Control": "public, max-age=86400, immutable" },
  }
 );
}
