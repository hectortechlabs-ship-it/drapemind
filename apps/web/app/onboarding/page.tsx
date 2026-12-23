"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useApi, useMe } from "@drapemind/api-client";
import { ProfileForm } from "@/components/profile-form";
import { StyleQuiz } from "@/components/quiz";
import { Hanger } from "@/components/garment";
import { Button, Problem, Skeleton } from "@/components/ui";
import { useQuiz } from "@/lib/quiz";
import { fail } from "@/lib/store";

const STEPS = [["you", "First, you", "Only what helps us dress you. Leave anything blank."], ["taste", "What do you like?", "Pick as many as you want, or none."], ["limits", "What are the rules?", "Every look we make will respect these."], ["body", "Your sizes", "For your own reference when you shop."], ["quiz", "Yes or no?", "Go with your first feeling. Swipe, tap or use the arrow keys."], ["done", "Your rail is ready", ""]] as const;
export default function Onboarding() {
  const api = useApi(), router = useRouter(), q = useMe(), [at, setAt] = useState(0), next = () => { setAt((a) => a + 1); scrollTo({ top: 0 }); }, quiz = useQuiz(next), [key, title, note] = STEPS[at];
  const finish = useAction(async (to: string) => { await api.me.profile({ onboarded_at: new Date().toISOString() }); return to; }, [["me"]], { onSuccess: (to) => router.replace(to), onError: fail }), samples = useAction(api.items.loadSamples, [["items"]], { onSuccess: () => finish.mutate("/app"), onError: fail });
  return <div className="wrap max-w-3xl py-8"><header className="flex items-center justify-between"><span className="font-serif text-2xl">DrapeMind</span>{key !== "done" && <Button kind="quiet" onClick={() => (at < 4 ? next() : setAt(5))}>Skip this</Button>}</header>
    <div className="relative mb-14 mt-6 h-[3px] bg-gold" role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={at + 1}><motion.span className="absolute top-0 -ml-5 text-gold" animate={{ left: `${4 + (at / (STEPS.length - 1)) * 92}%` }} transition={{ type: "spring", stiffness: 90, damping: 14 }}><Hanger className="w-10" /></motion.span></div>
    <main id="main"><h1 className="title">{title}</h1>{note && <p className="mb-10 mt-2 text-muted">{note}</p>}
      {q.isPending ? <Skeleton className="h-80" /> : q.isError ? <Problem error={q.error} retry={() => q.refetch()} /> : key === "quiz" ? <StyleQuiz busy={quiz.isPending} onDone={(a) => quiz.mutate(a)} /> : key === "done" ? <div><p className="mt-4 max-w-prose text-lg">Now hang something on it. Two tops, two bottoms and one pair of shoes are enough for your first look.</p><div className="mt-8 flex flex-wrap gap-3"><Button busy={finish.isPending} onClick={() => finish.mutate("/app/wardrobe/add")}>Add my clothes</Button><Button kind="line" busy={samples.isPending} onClick={() => samples.mutate(undefined)}>Look around with a sample wardrobe</Button></div><p className="mt-4 text-sm text-muted">The sample wardrobe is invented, labelled as such, and comes off in one tap in Settings.</p></div>
        : <ProfileForm key={key} me={q.data} sections={[key]} submit="Continue" onDone={next} />}
      {at > 0 && key !== "done" && <Button kind="quiet" className="mt-4 px-0" onClick={() => setAt(at - 1)}>Back</Button>}</main></div>;
}
