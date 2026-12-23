import { useLocale } from "@drapemind/api-client";
import { translator } from "@drapemind/utilities";
import { Tabs } from "expo-router";
import { Camera, MessageCircle, Shirt, Sun, User } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
export default function Layout() {
  const { c } = useTheme(), t = translator(useLocale()), bottom = useSafeAreaInsets().bottom;
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, tabBarActiveTintColor: c.ink, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontFamily: "InstrumentSans_400Regular", fontSize: 12, lineHeight: 16 }, tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line, height: 62 + bottom, paddingBottom: bottom + 4 } }}>
    <Tabs.Screen name="index" options={{ title: t("home"), tabBarIcon: ({ color }) => <Sun color={color} size={22} /> }} /><Tabs.Screen name="wardrobe" options={{ title: t("wardrobe"), tabBarIcon: ({ color }) => <Shirt color={color} size={22} /> }} />
    <Tabs.Screen name="add" options={{ title: t("takePhoto"), tabBarLabel: () => null, tabBarIcon: () => <View className="mt-3 size-14 items-center justify-center rounded-full bg-ink"><Camera color={c.bg} size={24} /></View> }} />
    <Tabs.Screen name="stylist" options={{ title: t("stylist"), tabBarIcon: ({ color }) => <MessageCircle color={color} size={22} /> }} /><Tabs.Screen name="profile" options={{ title: t("profile"), tabBarIcon: ({ color }) => <User color={color} size={22} /> }} /></Tabs>;
}
