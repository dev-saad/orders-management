import { resolveUserTz, todayUtcRangeForTz } from "@/lib/tz-range";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/* -----------------------------------------------------------------------------
   Helpers
----------------------------------------------------------------------------- */

type SupaCookie = { name: string; value: string; options: CookieOptions };

/**
 * Create a Supabase client that reads from `request.cookies` and writes into
 * `supabaseResponse.cookies` so we can forward them on redirects.
 */
function makeSupabase(request: NextRequest, supabaseResponse: NextResponse) {
 return createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
   cookies: {
    getAll() {
     return request.cookies.getAll();
    },
    setAll(cookiesToSet: SupaCookie[]) {
     // Mirror Supabase cookie writes into the response we control
     cookiesToSet.forEach(({ name, value, options }) => {
      supabaseResponse.cookies.set(name, value, options);
     });
    },
   },
  }
 );
}

/** Build a redirect response and copy any Supabase cookies we already set. */
function redirectPreservingSupabaseCookies(
 supabaseResponse: NextResponse,
 url: URL
) {
 const redirect = NextResponse.redirect(url);
 // Copy cookies Supabase wrote on `supabaseResponse` into the redirect
 supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
  redirect.cookies.set(name, value);
 });
 return redirect;
}

/* -----------------------------------------------------------------------------
   Main middleware logic (used by /middleware.ts)
----------------------------------------------------------------------------- */

export async function updateSession(request: NextRequest) {
 // Start with a response object Supabase can mutate with cookies
 const supabaseResponse = NextResponse.next({ request });

 // Wire up Supabase to read/write cookies correctly in middleware
 const supabase = makeSupabase(request, supabaseResponse);

 // ⚠️ Keep this: it ensures session cookies are hydrated correctly
 const {
  data: { user },
 } = await supabase.auth.getUser();

 const { pathname, searchParams } = request.nextUrl;

 // --- Auth gate ---
 if (!user && pathname.startsWith("/user")) {
  const url = request.nextUrl.clone();
  url.pathname = "/auth/login";
  return redirectPreservingSupabaseCookies(supabaseResponse, url);
 }

 // --- Default page size for list pages ---
 const needsPageSize =
  user &&
  (pathname.startsWith("/user/products") ||
   pathname.startsWith("/user/orders") ||
   pathname.startsWith("/user/customers")) &&
  !searchParams.get("pageSize");

 if (needsPageSize) {
  const url = request.nextUrl.clone();
  url.searchParams.set("pageSize", "40");
  return redirectPreservingSupabaseCookies(supabaseResponse, url);
 }

 // --- Default dateRange (user-local "today" → precise UTC Z instants) ---
 const isAnalyticsOrDashboard =
  pathname.startsWith("/user/dashboard") ||
  pathname.startsWith("/user/analytics");

 if (user && isAnalyticsOrDashboard && !searchParams.get("dateRange")) {
  const url = request.nextUrl.clone();

  // IANA tz from cookie set by your client reporter (fallback is fine)
  const tz = resolveUserTz({
   cookieTz: request.cookies.get("tz")?.value,
   fallback: "Asia/Dhaka",
  });

  // { from:"...Z", to:"...Z" } — stable for Supabase filtering everywhere
  const defaultRange = todayUtcRangeForTz(tz);

  // Don’t pre-encode — URLSearchParams encodes when writing to the URL
  url.searchParams.set("dateRange", JSON.stringify(defaultRange));
  return redirectPreservingSupabaseCookies(supabaseResponse, url);
 }

 // No redirect → continue. `supabaseResponse` already has any cookies set.
 return supabaseResponse;
}
