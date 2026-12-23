"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { allowed, configured, db, type Role } from "@/lib/client";

const RoleContext = createContext<Role>("support");
export const useRole = () => useContext(RoleContext);
type State = { at: "loading" } | { at: "out" } | { at: "none" } | { at: "in"; role: Role; email: string };

export function Shell({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } })), [state, setState] = useState<State>({ at: "loading" }), path = usePathname();
  useEffect(() => {
    if (!configured) { setState({ at: "out" }); return; }
    let live = true;
    const { data } = db().auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") return;
      if (!session) { qc.clear(); setState({ at: "out" }); return; }
      // Supabase asks for no awaiting inside this callback, so the role is read just after it.
      setTimeout(async () => { const { data: row } = await db().from("admin_roles").select("role").eq("user_id", session.user.id).maybeSingle(); if (live) setState(row ? { at: "in", role: row.role as Role, email: session.user.email ?? "" } : { at: "none" }); }, 0);
    });
    return () => { live = false; data.subscription.unsubscribe(); };
  }, [qc]);
  if (state.at === "loading") return <p className="p-10 text-muted" role="status">Checking who you are…</p>;
  if (state.at === "out") return <SignIn />;
  if (state.at === "none") return <main className="mx-auto max-w-md p-10"><h1 className="text-4xl">Staff only</h1><p className="mt-4 text-muted">This account has no staff role. An owner can add one in the database.</p><button className="btn mt-6" onClick={() => void db().auth.signOut()}>Sign out</button></main>;
  return <QueryClientProvider client={qc}><RoleContext.Provider value={state.role}><div className="mx-auto grid max-w-7xl gap-8 px-5 py-6 md:grid-cols-[12rem_1fr] md:py-10">
    <aside><p className="font-serif text-2xl">DrapeMind</p><p className="mb-5 text-sm text-muted">Staff, {state.role}</p>
      <nav aria-label="Sections" className="flex gap-1 overflow-x-auto md:flex-col">{allowed(state.role).map((s) => <Link key={s.id} href={`/${s.id}`} aria-current={path === `/${s.id}` ? "page" : undefined} className="whitespace-nowrap border-l-2 border-transparent px-3 py-2 text-muted hover:text-ink aria-[current=page]:border-gold aria-[current=page]:text-ink">{s.label}</Link>)}</nav>
      <button className="mt-5 max-w-full break-words px-3 text-left text-sm underline underline-offset-4" onClick={() => void db().auth.signOut()}>Sign out {state.email}</button></aside>
    <main id="main" className="min-w-0">{children}</main></div></RoleContext.Provider></QueryClientProvider>;
}
function SignIn() {
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError(""); const { error: err } = await db().auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) }); setBusy(false); if (err) setError(err.message); };
  return <main className="mx-auto grid min-h-dvh max-w-sm content-center p-6"><h1 className="text-4xl">DrapeMind staff</h1>{configured ? <form onSubmit={go} className="mt-6 grid gap-4">
    <label className="grid gap-1 text-sm text-muted">Email<input className="control text-base text-ink" name="email" type="email" autoComplete="username" required /></label>
    <label className="grid gap-1 text-sm text-muted">Password<input className="control text-base text-ink" name="password" type="password" autoComplete="current-password" required /></label>
    {error && <p role="alert" className="text-rose-ink">{error}</p>}<button className="btn" disabled={busy}>Sign in</button></form> : <p className="mt-4 text-muted">Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then build again.</p>}</main>;
}
