import { artFor, FABRIC, paints } from "@drapemind/design-tokens";
import { pathOf, useThumbs, type Item } from "@drapemind/api-client";
import { flatLay } from "@drapemind/recommendation-engine";
import type { Garment } from "@drapemind/shared-types";
import { Image } from "expo-image";
import { memo, useId } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeInUp } from "react-native-reanimated";
import Svg, { Defs, G, Path, Pattern } from "react-native-svg";
import { cx, T } from "./ui";

type Drawable = Pick<Garment, "category" | "colours" | "pattern"> & { name?: string; tags?: string[] };
/** The same drawings as the web app, from the shared design tokens. */
export const Art = memo(function Art({ g, style }: { g: Drawable; style?: StyleProp<ViewStyle> }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), p = paints(g.colours[0]?.hex ?? "#808285", g.colours[1]?.hex), f = FABRIC[g.pattern];
  return <Svg viewBox="0 0 200 240" width="100%" height="100%" style={style}>{f && <Defs><Pattern id={id} width={f.size} height={f.size} patternUnits="userSpaceOnUse"><Path d={f.d} {...(f.mode === "fill" ? { fill: p.accent } : { fill: "none", stroke: p.accent, strokeWidth: f.w })} /></Pattern></Defs>}
    {artFor(g).map((l, i) => { const one = (k: string, t?: string) => l.role === "line" ? <Path key={k} d={l.d} fill="none" stroke={p.line} strokeWidth={l.w ?? 1.3} strokeLinecap="round" transform={t} /> : <G key={k} transform={t}><Path d={l.d} fill={p[l.role]} fillRule="evenodd" />{f && l.role === "fill" && <Path d={l.d} fill={`url(#${id})`} fillRule="evenodd" />}</G>;
      return <G key={i}>{one("a")}{l.both && one("b", "translate(200 0) scale(-1 1)")}</G>; })}</Svg>;
});
/** The storage path is the cache key, so photos already seen still appear offline after their signed link expires. */
export const Piece = memo(function Piece({ item, url, path, className }: { item: Garment; url?: string; path?: string; className?: string }) {
  return <View accessible accessibilityRole="image" accessibilityLabel={item.name} className={cx("overflow-hidden", className)}>{url ? <Image source={{ uri: url, cacheKey: path }} contentFit="contain" cachePolicy="disk" transition={150} style={{ width: "100%", height: "100%" }} /> : <Art g={item} />}</View>;
});
export function usePiece() { const t = useThumbs(); return (g: Garment) => { const path = pathOf(g as Item, "thumbnail"); return { url: path ? t[path] : undefined, path }; }; }
export const Dot = ({ hex, size = 14 }: { hex: string; size?: number }) => <View className="rounded-full border border-ink/15" style={{ backgroundColor: hex, width: size, height: size }} />;

const enter = (from: [number, number]) => (Math.abs(from[0]) > Math.abs(from[1]) ? (from[0] < 0 ? FadeInLeft : FadeInRight) : from[1] < 0 ? FadeInUp : FadeInDown);
/** Reanimated skips these entrances by itself when the phone asks for reduced motion. */
export function Board({ items, onPick, still }: { items: Garment[]; onPick?: (g: Garment) => void; still?: boolean }) {
  const piece = usePiece(), spots = flatLay(items);
  return <View className="w-full overflow-hidden bg-panel/60" style={{ aspectRatio: 5 / 6 }}>{items.map((g, i) => { const s = spots.get(g.id); if (!s) return null; const inner = <Piece item={g} {...piece(g)} className="aspect-[5/6] w-full" />;
    return <Animated.View key={g.id} entering={still ? undefined : enter(s.from).duration(520).delay(i * 80)} style={{ position: "absolute", left: `${s.left}%`, top: `${s.top}%`, width: `${s.width}%`, zIndex: s.z }}>{onPick ? <Pressable accessibilityRole="button" accessibilityHint="Replace this piece" onPress={() => onPick(g)}>{inner}</Pressable> : inner}</Animated.View>; })}</View>;
}
export const Tag = ({ score }: { score: number }) => <Animated.View entering={FadeIn.delay(400)} accessible accessibilityLabel={`Score ${score} out of 100`} className="absolute right-4 top-0 z-20 items-center"><View className="h-4 w-px bg-gold" /><View className="items-center bg-surface px-4 pb-2 pt-2 shadow-lg shadow-black/20"><View className="mb-1 size-2 rounded-full border border-gold bg-panel" /><T className="font-serif text-3xl leading-9">{score}</T><T className="text-[11px] text-muted">out of 100</T></View></Animated.View>;
