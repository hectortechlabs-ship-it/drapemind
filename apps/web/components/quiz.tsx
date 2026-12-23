"use client";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Heart, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { QUIZ_LOOKS, type QuizLook } from "@drapemind/design-tokens";
import type { Garment } from "@drapemind/shared-types";
import { OutfitBoard } from "./outfit";
import { Button } from "./ui";

export type Answer = { look_id: string; liked: boolean; favourite?: boolean };
export const lookGarments = (l: QuizLook): Garment[] => l.pieces.map((p, i) => ({ id: `${l.id}-${i}`, name: p.name, category: p.category, colours: [{ hex: p.hex, name: "" }, ...(p.second ? [{ hex: p.second, name: "" }] : [])], pattern: p.pattern ?? "solid", formality: 3, warmth: 2, seasons: [], occasions: [], tags: l.tags, status: "available", favourite: false, wearCount: 0, lastWornOn: null, price: null, currency: "INR" }));
/** Sixteen looks to swipe, tap or answer from the keyboard. */
export function StyleQuiz({ onDone, busy }: { onDone: (a: Answer[]) => void; busy?: boolean }) {
  const [answers, setAnswers] = useState<Answer[]>([]), [dir, setDir] = useState(1), i = answers.length, look = QUIZ_LOOKS[i];
  const answer = useCallback((liked: boolean, favourite = false) => { setDir(liked ? 1 : -1); setAnswers((a) => (a.length < QUIZ_LOOKS.length ? [...a, { look_id: QUIZ_LOOKS[a.length].id, liked, favourite }] : a)); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === "INPUT") return; if (e.key === "ArrowRight") answer(true); if (e.key === "ArrowLeft") answer(false); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [answer]);
  if (!look) return <div className="fabric bg-panel/50 p-10"><h2 className="text-4xl">That tells us plenty.</h2><p className="mt-3 text-muted">You liked {answers.filter((a) => a.liked).length} of {QUIZ_LOOKS.length}. Your profile keeps learning from what you wear and rate.</p><div className="mt-6 flex gap-3"><Button busy={busy} onClick={() => onDone(answers)}>See my Style DNA</Button><Button kind="quiet" onClick={() => setAnswers([])}>Start over</Button></div></div>;
  return <div className="mx-auto w-full max-w-sm"><div className="mb-4 flex items-center justify-between text-sm text-muted"><span className="tabular-nums">{i + 1} of {QUIZ_LOOKS.length}</span>{i >= 6 && <button className="min-h-11 underline underline-offset-4" onClick={() => onDone(answers)}>That's enough</button>}</div>
    <div className="relative aspect-[5/6.6]"><AnimatePresence custom={dir} mode="popLayout"><Swipe key={look.id} dir={dir} look={look} onAnswer={answer} /></AnimatePresence></div>
    <div className="mt-6 flex items-center justify-center gap-4"><Button kind="line" size="icon" aria-label="Not for me" className="size-16 rounded-full" onClick={() => answer(false)}><X className="!size-6" /></Button><Button kind="quiet" size="icon" aria-label="Back" disabled={!i} onClick={() => setAnswers(answers.slice(0, -1))}><Undo2 /></Button><Button size="icon" aria-label="I like this" className="size-16 rounded-full" onClick={() => answer(true)}><Heart className="!size-6" /></Button></div><p className="mt-3 text-center"><button className="min-h-11 text-sm underline underline-offset-4" onClick={() => answer(true, true)}>This is exactly me</button></p></div>;
}
function Swipe({ look, onAnswer, dir }: { look: QuizLook; onAnswer: (liked: boolean) => void; dir: number }) {
  const x = useMotionValue(0), rotate = useTransform(x, [-200, 200], [-9, 9]), yes = useTransform(x, [30, 120], [0, 1]), no = useTransform(x, [-120, -30], [1, 0]);
  const end = (_: unknown, p: PanInfo) => { if (Math.abs(p.offset.x) > 110 || Math.abs(p.velocity.x) > 650) onAnswer(p.offset.x > 0); };
  return <motion.div drag="x" dragSnapToOrigin style={{ x, rotate }} onDragEnd={end} initial={{ opacity: 0, scale: 0.96, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ x: dir * 420, rotate: dir * 14, opacity: 0, transition: { duration: 0.32 } }} className="absolute inset-0 cursor-grab touch-pan-y bg-surface shadow-[0_18px_40px_rgba(25,25,25,.14)] active:cursor-grabbing">
    <OutfitBoard items={lookGarments(look)} animate={false} /><h2 className="px-5 py-4 text-2xl">{look.title}</h2><motion.span aria-hidden style={{ opacity: yes }} className="absolute left-5 top-5 bg-sage-ink px-3 py-1 text-bg">Yes</motion.span><motion.span aria-hidden style={{ opacity: no }} className="absolute right-5 top-5 bg-rose-ink px-3 py-1 text-bg">No</motion.span></motion.div>;
}
