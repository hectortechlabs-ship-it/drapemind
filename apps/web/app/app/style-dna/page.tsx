"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useItems, useLocale, useMe } from "@drapemind/api-client";
import { PALETTE } from "@drapemind/recommendation-engine";
import { QUIZ_LOOKS } from "@drapemind/design-tokens";
import { capital, showDay } from "@drapemind/utilities";
import { Bars } from "@/components/charts";
import { Meter } from "@/components/outfit";
import { StyleQuiz } from "@/components/quiz";
import { Button, Empty, PageHead, Select, Skeleton } from "@/components/ui";
import { useQuiz } from "@/lib/quiz";
import { fail, say } from "@/lib/store";
const top = (a: unknown, n = 6) => Object.entries((a ?? {}) as Record<string, number>).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, n);
export default function Dna() {
  const api = useApi(), items = useItems(), me = useMe(), locale = useLocale(), history = useQuery({ queryKey: ["style-history"], queryFn: api.me.styleHistory }).data ?? [], [quiz, setQuiz] = useState(false), [then, setThen] = useState(""), run = useQuiz(() => { setQuiz(false); say("Your Style DNA is updated."); });
  const learn = useAction(() => api.refreshStyle(items, QUIZ_LOOKS, "wear"), [["me"], ["styling"], ["style-history"]], { onSuccess: () => say("Updated from what you wear and rate."), onError: fail });
  if (me.isPending) return <Skeleton className="h-96" />; const s = me.data?.style, a = top(s?.aesthetics), old = history.find((h) => h.id === then) ?? (history.length > 1 ? history[0] : undefined);
  if (quiz) return <><PageHead title="Yes or no?" action={<Button kind="quiet" onClick={() => setQuiz(false)}>Stop</Button>} /><StyleQuiz busy={run.isPending} onDone={(x) => run.mutate(x)} /></>;
  if (!s || !a.length) return <><PageHead title="Style DNA" /><Empty title="Sixteen looks, two minutes" action={<Button onClick={() => setQuiz(true)}>Start the quiz</Button>}>Say yes or no to each. From then on it learns from what you wear.</Empty></>;
  return <><PageHead title={a.length > 1 ? `${capital(a[0][0])}, with a streak of ${a[1][0]}` : capital(a[0][0])} action={<><Button busy={learn.isPending} onClick={() => learn.mutate(undefined)}>Learn from my wears</Button><Button kind="line" onClick={() => setQuiz(true)}>Take the quiz again</Button></>}>Built from your quiz, your ratings and what you wear. It steers every look we make.</PageHead>
    <div className="grid gap-14 lg:grid-cols-2"><section className="space-y-4">{a.map(([k, v]) => <Meter key={k} label={capital(k)} value={Math.round(v * 100)} />)}</section><section><h2 className="mb-5 text-3xl">Colours you reach for</h2><Bars data={top(s.colours, 8).map(([k, v]) => [k, Math.round(v * 100)])} format={(n) => `${n}%`} swatch={(l) => PALETTE.find((p) => p.name === l)?.hex} /></section></div>
    <section className="mt-20"><h2 className="text-4xl">Style time machine</h2>{old && old.id !== s.id ? <><div className="mt-4 max-w-xs"><Select aria-label="Compare with" value={old.id} onChange={(e) => setThen(e.target.value)} options={history.filter((h) => h.id !== s.id).map((h) => [h.id, showDay(h.created_at, locale, { day: "numeric", month: "long", year: "numeric" })] as const)} /></div><ul className="mt-6 divide-y divide-line border-y border-line">{[...new Set([...top(old.aesthetics), ...a].map(([k]) => k))].map((k) => { const was = Math.round(((old.aesthetics as Record<string, number>)[k] ?? 0) * 100), now = Math.round(((s.aesthetics as Record<string, number>)[k] ?? 0) * 100); return <li key={k} className="grid grid-cols-[1fr_auto_auto] gap-6 py-3 tabular-nums"><span>{capital(k)}</span><span className="text-muted">{was} then</span><span>{now} now{now !== was && <span className="text-muted"> ({now > was ? "up" : "down"} {Math.abs(now - was)})</span>}</span></li>; })}</ul></> : <p className="mt-3 text-muted">Your first snapshot was saved on {showDay(s.created_at, locale, { day: "numeric", month: "long" })}. Come back after a few weeks of wearing and rating looks to see how you have changed.</p>}</section></>;
}
