import "../global.css";
import { BodoniModa_500Medium } from "@expo-google-fonts/bodoni-moda/500Medium";
import { InstrumentSans_400Regular } from "@expo-google-fonts/instrument-sans/400Regular";
import { InstrumentSans_600SemiBold } from "@expo-google-fonts/instrument-sans/600SemiBold";
import { useApi } from "@drapemind/api-client";
import { useQuery } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { router, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SessionProvider, useSession } from "@/session";
import { configured } from "@/supabase";
import { loadTheme, ThemeRoot, useTheme } from "@/theme";
import { Empty, Screen, Toaster } from "@/ui";

export { ErrorBoundary } from "expo-router";
export const unstable_settings = { anchor: "(tabs)" };
void SplashScreen.preventAutoHideAsync();
if (Platform.OS !== "web") Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

export default function Root() {
  const [fonts, error] = useFonts({ BodoniModa_500Medium, InstrumentSans_400Regular, InstrumentSans_600SemiBold }), [themed, setThemed] = useState(false);
  useEffect(() => { void loadTheme().finally(() => setThemed(true)); }, []);
  if (!(fonts || error) || !themed) return null;
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><ThemeRoot><SessionProvider><Routes /></SessionProvider></ThemeRoot></SafeAreaProvider></GestureHandlerRootView>;
}
const STARTED = Date.now();
const PAGES = ["item/[id]", "looks", "saved", "calendar", "laundry", "travel", "planner", "wishlist", "insights", "colours", "notifications", "plan", "try-on", "settings"];
function Routes() {
  const session = useSession(), { dark, c } = useTheme(), api = useApi(), q = useQuery({ queryKey: ["me"], queryFn: api.me.load, enabled: !!session }), me = q.data, area = useSegments()[0] as string | undefined;
  // The copy saved on the phone may be older than the end of onboarding, so only a fresh answer can send someone back there.
  const inside = !!session, fresh = inside && q.dataUpdatedAt > STARTED && !!me && !me.profile.onboarded_at, wrong = session === undefined ? null : !inside && area !== "(auth)" ? "/welcome" : fresh && area !== "onboarding" ? "/onboarding" : inside && !fresh && me && (area === "(auth)" || area === "onboarding") ? "/" : null;
  useEffect(() => { if (session !== undefined || !configured) void SplashScreen.hideAsync(); }, [session]);
  // Guards below decide what may be opened; this moves the person to where they belong when that changes.
  useEffect(() => { if (wrong) router.replace(wrong as never); }, [wrong]);
  // Tapping the morning notification opens the screen it is about. Only our own in-app paths are followed.
  useEffect(() => { if (Platform.OS === "web") return; const s = Notifications.addNotificationResponseReceivedListener((r) => { if (r.notification.request.content.data?.link === "/app") router.navigate("/"); }); return () => s.remove(); }, []);
  if (!configured) return <Screen back={false}><Empty title="Not connected yet">This build has no Supabase address. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then build again.</Empty></Screen>;
  if (session === undefined) return null;
  return <><StatusBar style={dark ? "light" : "dark"} /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
    <Stack.Protected guard={inside && !fresh}><Stack.Screen name="(tabs)" />{PAGES.map((p) => <Stack.Screen key={p} name={p} />)}</Stack.Protected>
    <Stack.Protected guard={fresh}><Stack.Screen name="onboarding" /></Stack.Protected>
    <Stack.Protected guard={!inside}><Stack.Screen name="(auth)/welcome" /><Stack.Screen name="(auth)/sign-in" /></Stack.Protected></Stack><Toaster /></>;
}
