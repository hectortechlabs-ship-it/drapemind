import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
export async function GET(req: NextRequest) {
  const store = await cookies(), code = req.nextUrl.searchParams.get("code"), wanted = req.nextUrl.searchParams.get("next") ?? "/app";
  const next = wanted.startsWith("/") && !wanted.startsWith("//") && !wanted.includes("\\") ? wanted : "/app";
  if (code) {
    const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { cookies: { getAll: () => store.getAll(), setAll: (l) => l.forEach(({ name, value, options }) => store.set(name, value, options)) } });
    if (!(await sb.auth.exchangeCodeForSession(code)).error) return NextResponse.redirect(new URL(next, req.nextUrl.origin));
  }
  return NextResponse.redirect(new URL("/login?problem=link", req.nextUrl.origin));
}
