import { lookGarments, QUIZ_LOOKS } from "@drapemind/design-tokens";
import { Heart, Undo2, X } from "lucide-react-native";
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Board } from "./garment";
import { useTheme } from "./theme";
import { Btn, H, IconBtn, T } from "./ui";

export type Answer = { look_id: string; liked: boolean; favourite?: boolean };
export function Quiz({ onDone, busy }: { onDone: (a: Answer[]) => void; busy: boolean }) {
  const [a, setA] = useState<Answer[]>([]), { c } = useTheme(), look = QUIZ_LOOKS[a.length], add = (liked: boolean, favourite = false) => setA((s) => (s.length < QUIZ_LOOKS.length ? [...s, { look_id: QUIZ_LOOKS[s.length].id, liked, favourite }] : s));
  if (!look) return <View><H>That tells us plenty.</H><T className="my-4 text-muted">You liked {a.filter((x) => x.liked).length} of {QUIZ_LOOKS.length}. Your profile keeps learning from what you wear and rate.</T><Btn busy={busy} onPress={() => onDone(a)}>Save my style</Btn></View>;
  return <View><View className="flex-row items-center justify-between"><T className="text-sm text-muted">{a.length + 1} of {QUIZ_LOOKS.length}</T>{a.length >= 6 && <Btn kind="quiet" busy={busy} onPress={() => onDone(a)}>That’s enough</Btn>}</View><Swipe key={look.id} onAnswer={add}><Board items={lookGarments(look)} still /><H className="px-4 py-4 text-2xl">{look.title}</H></Swipe>
    <View className="mt-5 flex-row items-center justify-center gap-6"><IconBtn label="Not for me" className="size-16 rounded-full border border-ink/30" onPress={() => add(false)}><X color={c.ink} size={26} /></IconBtn><IconBtn label="Back" disabled={!a.length} onPress={() => setA(a.slice(0, -1))}><Undo2 color={a.length ? c.ink : c.line} size={20} /></IconBtn><IconBtn label="I like this" className="size-16 rounded-full bg-ink" onPress={() => add(true)}><Heart color={c.bg} size={26} /></IconBtn></View><Btn kind="quiet" className="mt-2" onPress={() => add(true, true)}>This is exactly me</Btn></View>;
}
function Swipe({ children, onAnswer }: { children: React.ReactNode; onAnswer: (liked: boolean) => void }) {
  const x = useSharedValue(0), { width } = useWindowDimensions();
  const pan = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-16, 16]).onUpdate((e) => { x.value = e.translationX; }).onEnd((e) => { if (Math.abs(e.translationX) > 110 || Math.abs(e.velocityX) > 900) { const yes = e.translationX > 0; x.value = withTiming((yes ? 1 : -1) * width * 1.3, { duration: 220 }, () => scheduleOnRN(onAnswer, yes)); } else x.value = withSpring(0); });
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${interpolate(x.value, [-200, 200], [-8, 8])}deg` }] }));
  return <GestureDetector gesture={pan}><Animated.View entering={FadeIn} style={s} className="mt-2 bg-surface shadow-lg shadow-black/15">{children}</Animated.View></GestureDetector>;
}
