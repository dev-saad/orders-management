// app/api/tz/route.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type Body = { tz: string };

function isLikelyIanaTz(s: string): boolean {
 // Basic sanity check (e.g., "Asia/Dhaka", "America/New_York")
 return /^[A-Za-z]+(?:\/[A-Za-z0-9_\-+]+)+$/.test(s);
}

export async function POST(req: Request) {
 let body: Body | null = null;
 try {
  body = (await req.json()) as Body;
 } catch {
  return NextResponse.json(
   { ok: false, error: "Invalid JSON" },
   { status: 400 }
  );
 }

 const tz = body?.tz?.trim();
 if (!tz || !isLikelyIanaTz(tz)) {
  return NextResponse.json(
   { ok: false, error: "Invalid time zone" },
   { status: 400 }
  );
 }

 const jar = await cookies();
 // 90 days
 jar.set("tz", tz, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 90,
 });

 return NextResponse.json({ ok: true });
}

export async function GET() {
 const tz = (await cookies()).get("tz")?.value ?? null;
 return NextResponse.json({ tz });
}
