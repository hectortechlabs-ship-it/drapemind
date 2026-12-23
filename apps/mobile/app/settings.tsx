import { useAction, useApi, useItems, useLocale, useMe } from "@drapemind/api-client";
import { CURRENCIES, LOCALES, type Currency, type Locale } from "@drapemind/shared-types";
import { localDay, plural, translator } from "@drapemind/utilities";
import { useQuery } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { File, Paths } from "expo-file-system";
import * as Notifications from "expo-notifications";
import { useEffect, useState, type ReactNode } from "react";
import { Platform, Share, View } from "react-native";
import { Pick } from "@/form";
import { signOut } from "@/session";
import { setTheme, type ThemeChoice } from "@/theme";
import { Btn, fail, Field, H, Loading, say, Screen, Sheet, T, Toggle } from "@/ui";

const Block = ({ title, children }: { title: string; children: ReactNode }) => <View className="mb-8 border-t border-line pt-6"><H className="mb-3 text-2xl">{title}</H>{children}</View>;
async function pushToken() {
  if (Platform.OS === "web" || !Device.isDevice) throw new Error("Reminders on the lock screen need a real phone.");
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("default", { name: "Reminders", importance: Notifications.AndroidImportance.DEFAULT });
  if (!(await Notifications.requestPermissionsAsync()).granted) throw new Error("Allow notifications for DrapeMind in your phone’s settings.");
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined; if (!projectId) throw new Error("This build cannot receive push reminders yet."); return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}
export default function Settings() {
  const api = useApi(), me = useMe().data, items = useItems(), t = translator(useLocale()), consents = useQuery({ queryKey: ["consents"], queryFn: api.me.consents }).data ?? {}, demo = items.filter((g) => g.row.is_demo).length, [look, setLook] = useState<ThemeChoice>("system"), [bye, setBye] = useState(false), [word, setWord] = useState(""), [name, setName] = useState<string | null>(null), [city, setCity] = useState<string | null>(null);
  useEffect(() => { void AsyncStorage.getItem("theme").then((x) => setLook((x as ThemeChoice) ?? "system")); }, []);
  const profile = useAction((v: Parameters<typeof api.me.profile>[0]) => api.me.profile(v), [["me"], ["weather"]], { onSuccess: () => say("Saved."), onError: fail }), consent = useAction((v: { p: string; on: boolean }) => api.me.consent(v.p, v.on), [["consents"]], { onError: fail }), notify = useAction(async (v: Parameters<typeof api.me.notify>[0]) => { if (v.morning_outfit) await api.social.device(await pushToken(), Platform.OS as "ios"); await api.me.notify(v); }, [["me"]], { onError: fail });
  const samples = useAction(async () => { if (demo) await api.items.clearSamples(); else await api.items.loadSamples(); }, [["items"], ["outfits"], ["entitlements"], ["wears"]], { onError: fail }), save = useAction(async () => { const f = new File(Paths.cache, `drapemind-${localDay()}.json`); if (f.exists) f.delete(); f.create(); f.write(JSON.stringify(await api.me.export(), null, 2)); await Share.share(Platform.OS === "ios" ? { url: f.uri } : { message: await f.text() }); }, [], { onError: fail });
  const del = useAction(async () => { await api.me.deleteAccount(); await signOut(); }, [], { onError: fail });
  if (!me) return <Screen title={t("settings")}><Loading /></Screen>; const n = me.notify;
  return <Screen title={t("settings")}><Field label="Your name" value={name ?? me.profile.display_name ?? ""} onChangeText={setName} /><Field label="Your city" hint="For the weather" value={city ?? me.profile.city ?? ""} onChangeText={setCity} /><Btn kind="line" className="mb-8 self-start" disabled={name === null && city === null} busy={profile.isPending} onPress={() => profile.mutate({ display_name: (name ?? me.profile.display_name)?.trim() || null, city: (city ?? me.profile.city)?.trim() || null })}>{t("save")}</Btn>
    <Block title="Look and language"><Pick label="Appearance" value={look} options={["system", "light", "dark"] as const} labels={{ system: "Same as the phone" }} onChange={(x) => { setLook(x); setTheme(x); }} /><Pick label="Language" value={me.profile.locale as Locale} options={LOCALES} labels={{ en: "English", hi: "हिन्दी", gu: "ગુજરાતી" }} onChange={(locale) => profile.mutate({ locale })} /><Pick label="Currency" value={me.profile.currency as Currency} options={CURRENCIES} onChange={(currency) => profile.mutate({ currency })} /></Block>
    <Block title="Reminders"><Toggle label="Morning look" hint={`At ${String(n.morning_hour).padStart(2, "0")}:00 each day`} value={n.morning_outfit} onChange={(morning_outfit) => notify.mutate({ morning_outfit })} /><Toggle label="Laundry building up" value={n.laundry} onChange={(laundry) => notify.mutate({ laundry })} /><Toggle label="Events coming up" value={n.events} onChange={(events) => notify.mutate({ events })} /></Block>
    <Block title="Privacy">{([["ai_photo_processing", "Recognise clothes with AI", "Sends reduced photos of clothes to our AI provider"], ["selfie_analysis", "Analyse a selfie for colours", "One reading at a time, never stored"], ["virtual_try_on", "Show outfits on my photo", "Your photo stays private until you delete it on the website"], ["model_training", "Let my photos help train models", "Off unless you turn it on. We do not train any model today."]] as const).map(([p, l, h]) => <Toggle key={p} label={l} hint={h} value={!!consents[p]} onChange={(on) => consent.mutate({ p, on })} />)}</Block>
    <Block title="Sample wardrobe"><T className="mb-3 text-muted">{demo ? `${plural(demo, "invented piece")} on your rail.` : "Invented pieces to explore with, marked as samples."}</T><Btn kind="line" busy={samples.isPending} onPress={() => samples.mutate(undefined)}>{demo ? "Remove the samples" : "Add samples"}</Btn></Block>
    <Block title="Your data"><View className="gap-3">{Platform.OS !== "web" && <Btn kind="line" busy={save.isPending} onPress={() => save.mutate(undefined)}>Export everything</Btn>}<Btn kind="line" onPress={() => void signOut()}>{t("signOut")}</Btn><Btn kind="danger" onPress={() => setBye(true)}>Delete my account</Btn></View></Block>
    <Sheet open={bye} onClose={() => setBye(false)} title="Delete your account?"><T className="mb-4 text-muted">Your clothes, photos, looks, history and conversations are erased for good. If you have a paid plan, cancel it first.</T><Field label="Type DELETE to confirm" autoCapitalize="characters" autoCorrect={false} value={word} onChangeText={setWord} /><Btn kind="danger" disabled={word !== "DELETE"} busy={del.isPending} onPress={() => del.mutate(undefined)}>Delete everything</Btn></Sheet></Screen>;
}
