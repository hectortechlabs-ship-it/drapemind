import { useAction, useApi, useLocale } from "@drapemind/api-client";
import { showDay, translator } from "@drapemind/utilities";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Btn, Empty, fail, Loading, Problem, Screen, T } from "@/ui";
const TO: Record<string, string> = { "/app": "/", "/app/calendar": "/calendar", "/app/laundry": "/laundry" };
export default function Notifications() {
  const api = useApi(), locale = useLocale(), t = translator(locale), q = useQuery({ queryKey: ["notifications"], queryFn: api.social.notifications }), read = useAction((ids: string[]) => api.social.read(ids), [["notifications"]], { onError: fail }), fresh = (q.data ?? []).filter((n) => !n.read_at).map((n) => n.id);
  return <Screen title={t("notifications")} action={fresh.length > 0 && <Btn kind="quiet" onPress={() => read.mutate(fresh)}>Mark all read</Btn>}>{q.isPending ? <Loading /> : q.isError && !q.data ? <Problem error={q.error} retry={() => void q.refetch()} /> : !q.data?.length ? <Empty title="All quiet">Reminders about events and laundry appear here.</Empty> : q.data.map((n) => <Pressable key={n.id} accessibilityRole="button" onPress={() => { if (!n.read_at) read.mutate([n.id]); const to = n.link && TO[n.link]; if (to) router.push(to as never); }} className="flex-row gap-3 border-b border-line py-4"><View className={`mt-2 size-2 rounded-full ${n.read_at ? "bg-transparent" : "bg-gold"}`} /><View className="flex-1"><T className="font-medium">{n.title}</T>{n.body && <T className="text-muted">{n.body}</T>}<T className="text-sm text-muted">{showDay(n.created_at, locale)}</T></View></Pressable>)}</Screen>;
}
