import { QUIZ_LOOKS } from "@drapemind/design-tokens";
import { useAction, useApi, useItems, useMe } from "@drapemind/api-client";
import { AESTHETICS, FITS, type Aesthetic } from "@drapemind/shared-types";
import { useState } from "react";
import { View } from "react-native";
import { Quiz } from "@/quiz";
import { Btn, Chips, fail, Field, H, Loading, Problem, Screen, T } from "@/ui";

const FABRICS = ["cotton", "linen", "silk", "wool", "denim", "leather", "polyester"] as const;
export default function Onboarding() {
  const api = useApi(), me = useMe(), items = useItems(), [at, setAt] = useState(0), next = () => setAt((x) => x + 1), [v, setV] = useState<{ name?: string; city?: string }>({}), [style, setStyle] = useState<Aesthetic[]>([]), [avoid, setAvoid] = useState<(typeof FABRICS)[number][]>([]), [fit, setFit] = useState<(typeof FITS)[number][]>([]);
  const you = useAction(() => api.me.profile({ display_name: (v.name ?? me.data!.profile.display_name)?.trim() || null, city: v.city?.trim() || null }), [["me"]], { onSuccess: next, onError: fail }), taste = useAction(() => api.me.prefs({ aesthetics: style, avoid_materials: avoid, preferred_fit: fit[0] ?? null }), [["me"], ["styling"]], { onSuccess: next, onError: fail });
  const quiz = useAction(async (a: Parameters<typeof api.me.quiz>[0]) => { if (a.length) await api.me.quiz(a); return api.refreshStyle(items, QUIZ_LOOKS, "quiz"); }, [["styling"]], { onSuccess: next, onError: fail });
  const finish = useAction(async (samples: boolean) => { if (samples) await api.items.loadSamples(); await api.me.profile({ onboarded_at: new Date().toISOString() }); }, [["items"], ["me"]], { onError: fail });
  if (me.isPending) return <Screen back={false}><Loading /></Screen>; if (me.isError) return <Screen back={false}><Problem error={me.error} retry={() => void me.refetch()} /></Screen>;
  const [title, note] = [["First, you", "Only what helps us dress you. Leave anything blank."], ["What do you like?", "Pick as many as you want, or none."], ["Yes or no?", "Go with your first feeling. Swipe or tap."], ["Your rail is ready", "Add your own clothes, or look around with a sample wardrobe first."]][at];
  return <Screen back={false} title={title} note={note} action={at < 3 ? <Btn kind="quiet" onPress={next}>Skip</Btn> : undefined}><View className="mb-6 h-[3px] bg-line"><View className="h-full bg-gold" style={{ width: `${((at + 1) / 4) * 100}%` }} /></View>
    {at === 0 && <><Field label="Your name" value={v.name ?? me.data.profile.display_name ?? ""} onChangeText={(name) => setV({ ...v, name })} /><Field label="Your city" hint="For the weather. Optional." value={v.city ?? ""} onChangeText={(city) => setV({ ...v, city })} /><Btn busy={you.isPending} onPress={() => you.mutate(undefined)}>Next</Btn></>}
    {at === 1 && <><Chips options={AESTHETICS} value={style} onChange={setStyle} /><H className="mb-3 mt-8 text-2xl">How should things fit?</H><Chips one options={FITS} value={fit} onChange={setFit} /><H className="mb-3 mt-8 text-2xl">Anything you never wear?</H><Chips options={FABRICS} value={avoid} onChange={setAvoid} /><Btn className="mt-8" busy={taste.isPending} onPress={() => taste.mutate(undefined)}>Next</Btn></>}
    {at === 2 && <Quiz busy={quiz.isPending} onDone={(a) => quiz.mutate(a)} />}
    {at === 3 && <View className="gap-3"><Btn busy={finish.isPending && !finish.variables} onPress={() => finish.mutate(false)}>Start with my own clothes</Btn><Btn kind="line" busy={finish.isPending && !!finish.variables} onPress={() => finish.mutate(true)}>Try it with a sample wardrobe</Btn><T className="text-sm text-muted">Sample pieces are invented, marked as samples, and can be removed in Settings.</T></View>}</Screen>;
}
