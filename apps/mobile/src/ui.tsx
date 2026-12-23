import { ChevronLeft, X } from "lucide-react-native";
import { router } from "expo-router";
import { useEffect, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { cssInterop } from "nativewind";
import { twMerge } from "tailwind-merge";
import { create } from "zustand";
import { themeVars, useTheme } from "./theme";

/** Later classes win, so a caller can override the defaults below. */
export const cx = (...x: (string | false | null | undefined)[]) => twMerge(x);
cssInterop(Animated.View, { className: "style" });
export const T = ({ className, ...p }: ComponentProps<typeof Text>) => <Text className={cx("font-sans text-base text-ink", className)} {...p} />;
export const H = ({ className, ...p }: ComponentProps<typeof Text>) => <Text accessibilityRole="header" className={cx("font-serif text-3xl leading-9 text-ink", className)} {...p} />;

export function Btn({ children, kind = "solid", busy, disabled, className, icon, ...p }: { children: string; kind?: "solid" | "line" | "quiet" | "danger" | "gold"; busy?: boolean; icon?: ReactNode } & Omit<ComponentProps<typeof Pressable>, "children">) {
  const { c } = useTheme(), fg = { solid: "text-bg", line: "text-ink", quiet: "text-ink underline", danger: "text-white", gold: "text-[#191919]" }[kind];
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy), busy }} disabled={disabled || busy} className={cx("min-h-12 flex-row items-center justify-center gap-2 px-5 active:opacity-70", { solid: "bg-ink", line: "border border-ink/30", quiet: "px-1", danger: "bg-[#8A4A40]", gold: "bg-gold" }[kind], (disabled || busy) && "opacity-50", className)} {...p}>{busy ? <ActivityIndicator size="small" color={kind === "solid" ? c.bg : c.ink} /> : icon}<Text className={cx("font-medium text-base", fg)}>{children}</Text></Pressable>;
}
export const IconBtn = ({ label, children, className, ...p }: { label: string; children: ReactNode } & Omit<ComponentProps<typeof Pressable>, "children">) => <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} className={cx("size-12 items-center justify-center active:opacity-60", className)} {...p}>{children}</Pressable>;
export const Chip = ({ children, on, ...p }: { children: string; on?: boolean } & Omit<ComponentProps<typeof Pressable>, "children">) => <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} className={cx("min-h-11 justify-center border px-4", on ? "border-ink bg-ink" : "border-line bg-surface")} {...p}><Text className={cx("font-sans text-[15px]", on ? "text-bg" : "text-ink")}>{children}</Text></Pressable>;
export function Chips<K extends string>({ options, value, onChange, labels, one }: { options: readonly K[]; value: readonly K[]; onChange: (v: K[]) => void; labels?: Partial<Record<K, string>>; one?: boolean }) {
  return <View className="flex-row flex-wrap gap-2">{options.map((o) => <Chip key={o} on={value.includes(o)} onPress={() => onChange(one ? [o] : value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>{labels?.[o] ?? o[0].toUpperCase() + o.slice(1)}</Chip>)}</View>;
}
export function Field({ label, error, hint, children, ...p }: { label: string; error?: string; hint?: string; children?: ReactNode } & ComponentProps<typeof TextInput>) {
  const { c } = useTheme();
  return <View className="mb-5"><T className="mb-1.5 font-medium text-sm">{label}</T>{children ?? <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} className={cx("min-h-12 border bg-surface px-3 font-sans text-base text-ink", error ? "border-rose-ink" : "border-ink/25", p.multiline && "min-h-24 py-3")} textAlignVertical={p.multiline ? "top" : "center"} {...p} />}{error ? <T accessibilityLiveRegion="polite" className="mt-1 text-sm text-rose-ink">{error}</T> : hint ? <T className="mt-1 text-sm text-muted">{hint}</T> : null}</View>;
}
export const Toggle = ({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) => <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} onPress={() => onChange(!value)} className="min-h-14 flex-row items-center gap-4 py-2"><View className="flex-1"><T>{label}</T>{hint && <T className="text-sm text-muted">{hint}</T>}</View><View className={cx("h-7 w-12 justify-center rounded-full px-0.5", value ? "items-end bg-ink" : "items-start bg-line")}><View className="size-6 rounded-full bg-bg" /></View></Pressable>;
export const Note = ({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "rose" | "sage" }) => <View className={cx("my-3 border-l-2 pl-4", { gold: "border-gold", rose: "border-rose-ink", sage: "border-sage" }[tone])}><T className="text-[15px]">{children}</T></View>;
export const Empty = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => <View className="border-t-2 border-gold py-10"><H className="text-4xl leading-10">{title}</H><T className="mt-3 text-muted">{children}</T>{action && <View className="mt-6 gap-3">{action}</View>}</View>;
export const Loading = () => <View accessibilityLabel="Loading" className="gap-5 py-4"><View className="h-8 w-1/2 bg-panel/60" /><View className="h-72 bg-panel/60" /><View className="h-24 bg-panel/60" /></View>;
export const Problem = ({ error, retry }: { error: unknown; retry: () => void }) => <Empty title="That did not load" action={<Btn kind="line" onPress={retry}>Try again</Btn>}>{error instanceof Error ? error.message : "Check your connection."}</Empty>;
export const Meter = ({ label, value, note }: { label: string; value: number; note?: string }) => <View className="mb-4" accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: value }}><View className="flex-row justify-between"><T className="text-sm">{label}</T><T className="text-sm text-muted">{note ?? value}</T></View><View className="mt-1.5 h-[3px] bg-line"><View className="h-full bg-ink" style={{ width: `${Math.min(100, value)}%` }} /></View></View>;

/** Page frame. Tab screens show no back button; everything else does. */
export function Screen({ title, note, children, back = true, action, onRefresh, refreshing, footer }: { title?: string; note?: string; children: ReactNode; back?: boolean; action?: ReactNode; onRefresh?: () => void; refreshing?: boolean; footer?: ReactNode }) {
  const { c } = useTheme();
  return <SafeAreaView className="flex-1 bg-bg" edges={["top"]}><KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}><ScrollView contentContainerClassName="px-5 pb-28" keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.gold} /> : undefined}>
    {back && <IconBtn label="Back" className="-ml-3" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}><ChevronLeft color={c.ink} size={26} /></IconBtn>}
    {title && <View className={cx("mb-6 flex-row items-end justify-between gap-3", back ? "mt-1" : "mt-5")}><View className="flex-1"><H className="text-[40px] leading-[44px]">{title}</H>{note && <T className="mt-2 text-muted">{note}</T>}</View>{action}</View>}{children}</ScrollView>{footer}</KeyboardAvoidingView></SafeAreaView>;
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { c, dark } = useTheme(), pad = useSafeAreaInsets().bottom;
  return <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}><View className="flex-1 justify-end" style={themeVars[dark ? "dark" : "light"]}><Pressable accessibilityLabel="Close" className="absolute inset-0 bg-black/45" onPress={onClose} /><View className="max-h-[88%] bg-bg px-5 pt-3" style={{ paddingBottom: pad + 20 }}><View className="mb-3 flex-row items-center justify-between"><H className="flex-1 text-2xl">{title}</H><IconBtn label="Close" onPress={onClose}><X color={c.ink} size={22} /></IconBtn></View><ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView></View></View></Modal>;
}

const useToast = create<{ text: string; bad: boolean; n: number }>(() => ({ text: "", bad: false, n: 0 }));
export const say = (text: string) => useToast.setState((s) => ({ text, bad: false, n: s.n + 1 }));
export const fail = (e: unknown) => useToast.setState((s) => ({ text: e instanceof Error ? e.message : "Something went wrong. Please try again.", bad: true, n: s.n + 1 }));
export function Toaster() {
  const { text, bad, n } = useToast(), bottom = useSafeAreaInsets().bottom;
  useEffect(() => { if (!text) return; const t = setTimeout(() => useToast.setState({ text: "" }), bad ? 6500 : 3500); return () => clearTimeout(t); }, [n, text, bad]);
  return text ? <Animated.View key={n} entering={FadeInDown} exiting={FadeOut} pointerEvents="none" className="absolute inset-x-5" style={{ bottom: bottom + 84 }}><View accessibilityLiveRegion="assertive" className={cx("px-5 py-4", bad ? "bg-[#8A4A40]" : "bg-ink")}><Text className={cx("font-sans text-base", bad ? "text-white" : "text-bg")}>{text}</Text></View></Animated.View> : null;
}
