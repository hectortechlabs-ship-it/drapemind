"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi, useLocale } from "@drapemind/api-client";
import { showDay } from "@drapemind/utilities";
import { Button, ButtonLink, Empty, PageHead, Problem, Skeleton } from "@/components/ui";
import { fail } from "@/lib/store";
export default function Notifications() {
  const api = useApi(), locale = useLocale(), q = useQuery({ queryKey: ["notifications"], queryFn: api.social.notifications }), read = useAction((ids: string[]) => api.social.read(ids), [["notifications"]], { onError: fail });
  if (q.isPending) return <Skeleton className="h-80" />; if (q.isError) return <Problem error={q.error} retry={() => q.refetch()} />; const unread = q.data.filter((n) => !n.read_at).map((n) => n.id);
  return <><PageHead title="Notifications" action={unread.length ? <Button kind="line" onClick={() => read.mutate(unread)}>Mark all as read</Button> : null} />{q.data.length ? <ul className="max-w-3xl divide-y divide-line border-y border-line">{q.data.map((n) => <li key={n.id} className="flex items-start gap-4 py-4"><span className={`mt-2.5 size-2 shrink-0 rounded-full ${n.read_at ? "" : "bg-rose-ink"}`} /><div className="flex-1">{n.link?.startsWith("/") ? <Link href={n.link} onClick={() => !n.read_at && read.mutate([n.id])} className="hover:underline">{n.title}</Link> : n.title}{n.body && <p className="text-muted">{n.body}</p>}</div><span className="text-sm text-muted">{showDay(n.created_at, locale)}</span></li>)}</ul> : <Empty title="All quiet" action={<ButtonLink kind="line" href="/app/settings">Reminder settings</ButtonLink>}>Laundry and event reminders appear here.</Empty>}</>;
}
