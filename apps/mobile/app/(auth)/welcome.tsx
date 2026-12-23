import { sampleWardrobe } from "@drapemind/recommendation-engine";
import { router } from "expo-router";
import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Art } from "@/garment";
import { Btn, H, T } from "@/ui";

const RAIL = sampleWardrobe("2026-01-15").filter((g) => !["belt", "watch", "bag", "jewellery", "footwear"].includes(g.category)).slice(0, 8);
function Hanging({ i }: { i: number }) {
  const r = useSharedValue(0), still = useReducedMotion();
  useEffect(() => { if (!still) r.value = withDelay(i * 90, withRepeat(withSequence(withTiming(2.2, { duration: 1900 }), withTiming(-2.2, { duration: 1900 })), -1, true)); }, [i, r, still]);
  const s = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }], transformOrigin: "top" }));
  return <Animated.View style={[{ width: 104 }, s]}><View className="h-5 w-px self-center bg-gold" /><View className="h-32"><Art g={RAIL[i]} /></View></Animated.View>;
}
export default function Welcome() {
  return <SafeAreaView className="flex-1 bg-bg"><View className="mt-8 border-t-2 border-gold"><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">{RAIL.map((g, i) => <Hanging key={g.id} i={i} />)}</ScrollView></View>
    <View className="flex-1 justify-end px-6 pb-8"><T className="font-serif text-xl">DrapeMind</T><H className="mt-4 text-5xl leading-[54px]">Own less.{"\n"}Style more.{"\n"}Shop smarter.</H><T className="mt-5 text-muted">Dresses you from the clothes you already have, and tells you honestly when not to buy another.</T><Btn className="mt-8" onPress={() => router.push("/sign-in?new=1")}>Create account</Btn><Btn kind="line" className="mt-3" onPress={() => router.push("/sign-in")}>Sign in</Btn></View></SafeAreaView>;
}
