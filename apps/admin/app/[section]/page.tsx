"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useDeferredValue, useState, type ReactNode } from "react";
import type { Json, Row } from "@drapemind/database";
import { allowed, cash, db, must, size, when, type Section } from "@/lib/client";
import { useRole } from "../shell";

interface Overview { users: number; users_7d: number; items: number; outfits: number; open_tickets: number; plans: Record<string, number>; revenue: { currency: string; total: number; payments: number }[]; ai: { kind: string; status: string; jobs: number; cost_usd: number; input_tokens: number; output_tokens: number }[]; storage: { bucket_id: string; files: number; bytes: number }[] }
const useSet = (keys: string[]) => { const qc = useQueryClient(); return useMutation({ mutationFn: async (v: { target: string; key: string; value: Json }) => { const { error } = await db().rpc("admin_set", v); if (error) must({ data: null, error }); }, onSuccess: () => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] }))) }); };
const Head = ({ title, children }: { title: string; children?: ReactNode }) => <header className="mb-7"><h1 className="text-4xl">{title}</h1>{children && <p className="mt-2 max-w-prose text-muted">{children}</p>}</header>;
const Failed = ({ error }: { error: unknown }) => (error ? <p role="alert" className="my-4 border-l-2 border-rose-ink pl-4 text-rose-ink">{error instanceof Error ? error.message : "That did not work."}</p> : null);
/** Shows loading, failure and an honest empty line around whatever was fetched. */
function View<T>({ q, empty, children }: { q: { data?: T; error: unknown; isPending: boolean }; empty?: string; children: (d: T) => ReactNode }) {
  if (q.isPending) return <p role="status" className="text-muted">Loading…</p>; if (q.error || q.data === undefined) return <Failed error={q.error ?? new Error("Nothing came back.")} />;
  return empty && Array.isArray(q.data) && !q.data.length ? <p className="text-muted">{empty}</p> : <>{children(q.data)}</>;
}
const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={head[0]}><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;

function OverviewPage() {
  const q = useQuery({ queryKey: ["overview"], queryFn: async () => must(await db().rpc("admin_overview")) as unknown as Overview });
  return <><Head title="Overview">Totals only. Nobody’s clothes or photos can be opened from here.</Head><View q={q}>{(d) => <>
    <dl className="mb-10 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-ink py-6 lg:grid-cols-5">{([["People", d.users], ["New this week", d.users_7d], ["Pieces", d.items], ["Saved looks", d.outfits], ["Open tickets", d.open_tickets]] as const).map(([l, n]) => <div key={l}><dt className="text-sm text-muted">{l}</dt><dd className="font-serif text-4xl">{n.toLocaleString("en-IN")}</dd></div>)}</dl>
    <div className="grid gap-10 lg:grid-cols-2"><section><h2 className="mb-3 text-2xl">Plans</h2>{Object.keys(d.plans).length ? <Table head={["Plan", "People"]} rows={Object.entries(d.plans)} /> : <p className="text-muted">No subscriptions yet.</p>}</section>
      <section><h2 className="mb-3 text-2xl">Paid, last 30 days</h2>{d.revenue.length ? <Table head={["Currency", "Total", "Payments"]} rows={d.revenue.map((r) => [r.currency, cash(r.total, r.currency), r.payments])} /> : <p className="text-muted">No payments yet.</p>}</section>
      <section><h2 className="mb-3 text-2xl">AI, last 30 days</h2>{d.ai.length ? <Table head={["Job", "Result", "Count", "Tokens in", "Tokens out", "Cost"]} rows={d.ai.map((a) => [a.kind, a.status, a.jobs, a.input_tokens.toLocaleString("en-IN"), a.output_tokens.toLocaleString("en-IN"), `$${Number(a.cost_usd).toFixed(4)}`])} /> : <p className="text-muted">No AI jobs yet.</p>}</section>
      <section><h2 className="mb-3 text-2xl">Storage</h2>{d.storage.length ? <Table head={["Store", "Files", "Size"]} rows={d.storage.map((s) => [s.bucket_id, s.files, size(s.bytes)])} /> : <p className="text-muted">No files yet.</p>}</section></div></>}</View></>;
}
function People() {
  const [text, setText] = useState(""), [page, setPage] = useState(0), search = useDeferredValue(text.trim()), q = useQuery({ queryKey: ["people", search, page], queryFn: async () => must(await db().rpc("admin_users", { search, page })) });
  return <><Head title="People">Account details for support. Wardrobes stay private.</Head><label className="mb-5 block max-w-sm text-sm text-muted">Name or email<input type="search" className="control mt-1 text-base text-ink" value={text} onChange={(e) => { setText(e.target.value); setPage(0); }} /></label>
    <View q={q} empty="Nobody matches.">{(rows) => <Table head={["Person", "Plan", "Pieces", "Joined", "Last sign-in"]} rows={rows.map((u) => [<><span className="block">{u.display_name || "No name"}</span><span className="text-muted">{u.email}</span></>, `${u.plan_id ?? "free"}, ${u.status ?? "active"}`, u.items, when(u.created_at), when(u.last_sign_in_at)])} />}</View>
    <div className="mt-5 flex gap-3"><button className="btn-line" disabled={!page} onClick={() => setPage(page - 1)}>Newer</button><button className="btn-line" disabled={(q.data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Older</button></div></>;
}
function Support() {
  const qc = useQueryClient(), [show, setShow] = useState("open"), q = useQuery({ queryKey: ["tickets", show], queryFn: async () => must(await db().from("support_tickets").select("*").eq("status", show).order("created_at", { ascending: false }).limit(100)) });
  const move = useMutation({ mutationFn: async (v: { id: string; status: string }) => must(await db().from("support_tickets").update({ status: v.status }).eq("id", v.id).select("id").single()), onSuccess: () => qc.invalidateQueries({ queryKey: ["tickets"] }) });
  return <><Head title="Support" /><label className="mb-5 block max-w-52 text-sm text-muted">Show<select className="control mt-1 text-base text-ink" value={show} onChange={(e) => setShow(e.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></label><Failed error={move.error} />
    <View q={q} empty="Nothing here.">{(rows) => <ul>{rows.map((t) => <li key={t.id} className="border-t border-line py-5"><h2 className="text-2xl">{t.subject}</h2><p className="mt-1 text-sm text-muted">{when(t.created_at)}, {t.email ? <a className="underline" href={`mailto:${encodeURIComponent(t.email)}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`}>{t.email}</a> : "no reply address"}</p><p className="my-3 max-w-prose whitespace-pre-wrap">{t.message}</p>
      <div className="flex gap-3">{([["open", "Reopen"], ["in_progress", "Take it"], ["resolved", "Resolve"]] as const).filter(([s]) => s !== t.status).map(([s, l]) => <button key={s} className="btn-line" disabled={move.isPending} onClick={() => move.mutate({ id: t.id, status: s })}>{l}</button>)}</div></li>)}</ul>}</View></>;
}
function Payments() { const q = useQuery({ queryKey: ["payments"], queryFn: async () => must(await db().rpc("admin_payments")) }); return <><Head title="Payments">The last 200 events the payment providers sent us. Refunds are made in their dashboards.</Head><View q={q} empty="No payments yet.">{(rows) => <Table head={["When", "Event", "Amount", "Result", "Provider", "Reference"]} rows={rows.map((p) => [when(p.created_at), p.kind, cash(p.amount, p.currency), p.status, p.provider, p.provider_payment_id ?? p.provider_event_id])} />}</View></>; }
function Plans() {
  const q = useQuery({ queryKey: ["plans"], queryFn: async () => must(await db().from("plans").select("*").order("sort")) }), set = useSet(["plans"]);
  return <><Head title="Plans and limits">The price here is what people see. What they pay is set on the plan at Razorpay or Stripe, so change both together.</Head><Failed error={set.error} /><View q={q}>{(rows) => <div className="grid gap-10">{rows.map((p) => <PlanForm key={p.id} p={p} busy={set.isPending} save={(value) => set.mutateAsync({ target: "plan", key: p.id, value })} />)}</div>}</View></>;
}
function PlanForm({ p, busy, save }: { p: Row<"plans">; busy: boolean; save: (v: Json) => Promise<unknown> }) {
  const [bad, setBad] = useState(""), [saved, setSaved] = useState(false);
  return <form className="border-t border-ink pt-5" onChange={() => setSaved(false)} onSubmit={async (e) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "").trim(); let limits: Json;
    try { limits = JSON.parse(s("limits")) as Json; if (!limits || typeof limits !== "object" || Array.isArray(limits) || Object.values(limits).some((v) => typeof v !== "number" && typeof v !== "boolean" && v !== null)) throw 0; } catch { setBad("Limits must be names with a number, true, false or null."); return; }
    setBad(""); try { await save({ price_inr: Number(s("price_inr")), price_usd: Number(s("price_usd")), limits, razorpay_plan_id: s("razorpay_plan_id"), stripe_price_id: s("stripe_price_id") }); setSaved(true); } catch { /* shown above the list */ } }}>
    <h2 className="mb-4 text-2xl">{p.name}</h2><div className="grid gap-4 sm:grid-cols-2">{([["price_inr", "Price shown in rupees", p.price_inr], ["price_usd", "Price shown in dollars", p.price_usd], ["razorpay_plan_id", "Razorpay plan id", p.razorpay_plan_id], ["stripe_price_id", "Stripe price id", p.stripe_price_id]] as const).map(([n, l, v]) => <label key={n} className="grid gap-1 text-sm text-muted">{l}<input className="control text-base text-ink" name={n} defaultValue={v ?? ""} {...(n.startsWith("price") ? { type: "number", min: 0, step: "0.01", required: true } : {})} /></label>)}
      <label className="grid gap-1 text-sm text-muted sm:col-span-2">Limits<textarea className="control font-mono text-sm text-ink" rows={8} name="limits" defaultValue={JSON.stringify(p.limits, null, 2)} /></label></div>{bad && <p role="alert" className="mt-2 text-rose-ink">{bad}</p>}<button className="btn mt-4" disabled={busy}>Save {p.name}</button>{saved && <span role="status" className="ml-4 text-sage-ink">Saved.</span>}</form>;
}
function Jobs() { const q = useQuery({ queryKey: ["jobs"], queryFn: async () => must(await db().rpc("admin_failed_jobs")) }); return <><Head title="Failed jobs">Errors from AI and try-on. The photos and messages involved are not shown.</Head><View q={q} empty="Nothing has failed.">{(rows) => <Table head={["When", "Job", "Provider", "Model", "Error"]} rows={rows.map((j) => [when(j.created_at), j.kind, j.provider, j.model, j.error])} />}</View></>; }
function Switches() {
  const flags = useQuery({ queryKey: ["flags"], queryFn: async () => must(await db().from("feature_flags").select("*").order("key")) }), cats = useQuery({ queryKey: ["categories"], queryFn: async () => must(await db().from("clothing_categories").select("*").order("sort")) }), set = useSet(["flags", "categories"]);
  const Box = ({ on, label, note, target, k }: { on: boolean; label: string; note?: string; target: string; k: string }) => <label className="flex min-h-11 items-center gap-3 border-b border-line py-2"><input type="checkbox" className="size-5 accent-[var(--sage-ink)]" checked={on} disabled={set.isPending} onChange={() => set.mutate({ target, key: k, value: !on })} /><span>{label}{note && <span className="block text-sm text-muted">{note}</span>}</span></label>;
  return <><Head title="Switches">A feature turned off here stops for everyone at once.</Head><Failed error={set.error} /><h2 className="mb-2 text-2xl">Features</h2><View q={flags}>{(rows) => <>{rows.map((f) => <Box key={f.key} on={f.enabled} label={f.description ?? f.key} note={`Changed ${when(f.updated_at)}`} target="flag" k={f.key} />)}</>}</View><h2 className="mb-2 mt-10 text-2xl">Clothing types people can add</h2><View q={cats}>{(rows) => <div className="gap-x-10 sm:columns-2 lg:columns-3">{rows.map((c) => <Box key={c.slug} on={c.active} label={c.label} target="category" k={c.slug} />)}</div>}</View></>;
}
function Announce() {
  const set = useSet(["log"]), [title, setTitle] = useState(""), [body, setBody] = useState(""), [sure, setSure] = useState(false);
  return <><Head title="Announce">Puts a note in the app for every person. It cannot be taken back.</Head><form className="grid max-w-lg gap-4" onSubmit={(e) => { e.preventDefault(); if (!sure) { setSure(true); return; } set.mutate({ target: "announce", key: title.trim(), value: body.trim() }, { onSuccess: () => { setTitle(""); setBody(""); }, onSettled: () => setSure(false) }); }}>
    <label className="grid gap-1 text-sm text-muted">Title<input className="control text-base text-ink" required maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setSure(false); }} /></label><label className="grid gap-1 text-sm text-muted">Message<textarea className="control text-base text-ink" rows={4} required maxLength={500} value={body} onChange={(e) => { setBody(e.target.value); setSure(false); }} /></label><Failed error={set.error} />{set.isSuccess && !title && <p role="status" className="text-sage-ink">Sent to everyone.</p>}<button className="btn justify-self-start" disabled={set.isPending}>{sure ? "Yes, send to everyone" : "Send"}</button></form></>;
}
function Log() { const q = useQuery({ queryKey: ["log"], queryFn: async () => must(await db().from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200)) }); return <><Head title="Audit log">Staff actions and account events, newest first.</Head><View q={q} empty="Nothing recorded yet.">{(rows) => <Table head={["When", "Action", "On", "Details", "By"]} rows={rows.map((r) => [when(r.created_at), r.action, r.target, <code key="d" className="break-all text-xs">{r.details == null ? "" : JSON.stringify(r.details)}</code>, <span key="a" className="text-xs text-muted">{r.actor_id?.slice(0, 8)}</span>])} />}</View></>; }

const PAGES: Record<Section, () => ReactNode> = { overview: OverviewPage, people: People, support: Support, payments: Payments, plans: Plans, jobs: Jobs, switches: Switches, announce: Announce, log: Log };
export default function Page() {
  const id = useParams<{ section: string }>().section as Section, role = useRole(), Body = PAGES[id];
  if (!Body) return <Head title="No such page" />; if (!allowed(role).some((s) => s.id === id)) return <Head title="Not part of your role">Ask an owner if you need this page.</Head>;
  return <Body />;
}
