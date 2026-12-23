import { useEntitlements, useLocale, useMe } from "@drapemind/api-client";
import { translator, type Key } from "@drapemind/utilities";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Bell, CalendarDays, ChartColumn, ChevronRight, CreditCard, Heart, Luggage, Palette, ScanFace, Settings, ShoppingBag, Sparkles, WashingMachine, ExternalLink, Star } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { SITE } from "@/supabase";
import { useTheme } from "@/theme";
import { H, Screen, T } from "@/ui";

const GROUPS: [string, [Key, string, typeof Bell][]][] = [["Dress", [["outfits", "/looks", Sparkles], ["saved", "/saved", Heart], ["calendar", "/calendar", CalendarDays], ["travel", "/travel", Luggage], ["tryon", "/try-on", ScanFace]]], ["Care and spend", [["laundry", "/laundry", WashingMachine], ["planner", "/planner", ShoppingBag], ["wishlist", "/wishlist", Star], ["analytics", "/insights", ChartColumn]]], ["You", [["colours", "/colours", Palette], ["notifications", "/notifications", Bell], ["subscription", "/plan", CreditCard], ["settings", "/settings", Settings]]]];
const Row = ({ label, icon: I, onPress, out }: { label: string; icon: typeof Bell; onPress: () => void; out?: boolean }) => { const { c } = useTheme(); return <Pressable accessibilityRole={out ? "link" : "button"} onPress={onPress} className="min-h-14 flex-row items-center gap-4 border-b border-line active:opacity-60"><I color={c.ink} size={20} /><T className="flex-1 text-lg">{label}</T>{out ? <ExternalLink color={c.muted} size={18} /> : <ChevronRight color={c.muted} size={18} />}</Pressable>; };
export default function Profile() {
  const me = useMe().data, plan = useEntitlements().data?.name, t = translator(useLocale());
  return <Screen back={false} title={me?.profile.display_name ?? t("profile")} note={[me?.profile.city, plan && `${plan} plan`].filter(Boolean).join(", ")}>{GROUPS.map(([g, rows]) => <View key={g} className="mb-8"><H className="mb-1 text-xl">{g}</H>{rows.map(([k, to, icon]) => <Row key={k} label={t(k)} icon={icon} onPress={() => router.push(to as never)} />)}</View>)}
    {!!SITE && <View className="mb-8"><H className="mb-1 text-xl">On the web app</H><T className="mb-2 text-sm text-muted">Your account is the same there.</T>{([["builder", "/app/fitting-room"], ["compare", "/app/compare"], ["inspire", "/app/recreate"], ["shared", "/app/shared"], ["challenges", "/app/challenges"], ["dna", "/app/style-dna"], ["help", "/app/help"]] as [Key, string][]).map(([k, to]) => <Row key={k} out label={t(k)} icon={Sparkles} onPress={() => void WebBrowser.openBrowserAsync(SITE + to)} />)}</View>}</Screen>;
}
