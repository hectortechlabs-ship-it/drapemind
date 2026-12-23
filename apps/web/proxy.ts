import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Refreshes the session cookie and keeps signed-out visitors out of /app. Data itself is protected by row level security. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => { list.forEach(({ name, value }) => request.cookies.set(name, value)); response = NextResponse.next({ request }); list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)); },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname, guarded = path.startsWith("/app") || path === "/onboarding" || path === "/reset";
  const go = (to: string) => { const r = NextResponse.redirect(new URL(to, request.url)); response.cookies.getAll().forEach((c) => r.cookies.set(c)); return r; };
  if (!data?.claims && guarded) return go(`/login?next=${encodeURIComponent(path + request.nextUrl.search)}`);
  if (data?.claims && (path === "/login" || path === "/signup")) return go("/app");
  return response;
}
export const config = { matcher: ["/app/:path*", "/onboarding", "/reset", "/login", "/signup"] };
