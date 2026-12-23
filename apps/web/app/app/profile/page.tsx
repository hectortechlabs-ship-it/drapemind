"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useAction, useApi, useEntitlements, useItems, useLocale, useMe, useSigned } from "@drapemind/api-client";
import { translator, type Key } from "@drapemind/utilities";
import { ProfileForm } from "@/components/profile-form";
import { PageHead, Problem, Skeleton } from "@/components/ui";
import { decode, draw, toBlob } from "@/lib/images";
import { fail, say } from "@/lib/store";
const LINKS: [Key, string][] = [["colours", "/app/colours"], ["dna", "/app/style-dna"], ["analytics", "/app/analytics"], ["calendar", "/app/calendar"], ["travel", "/app/travel"], ["shop", "/app/shop"], ["shared", "/app/shared"], ["challenges", "/app/challenges"], ["subscription", "/app/subscription"], ["settings", "/app/settings"], ["help", "/app/help"]];
export default function Profile() {
  const api = useApi(), q = useMe(), t = translator(useLocale()), plan = useEntitlements().data, items = useItems(), avatar = q.data?.profile.avatar_path, urls = useSigned("profile-images", useMemo(() => [avatar], [avatar]));
  const photo = useAction(async (f: File) => { const path = await api.files.upload("profile-images", await toBlob(draw(await decode(f), 512))); await api.me.profile({ avatar_path: path }); if (avatar) await api.files.remove("profile-images", [avatar]); }, [["me"]], { onSuccess: () => say("Photo updated."), onError: fail });
  if (q.isPending) return <Skeleton className="h-96" />; if (q.isError) return <Problem error={q.error} retry={() => q.refetch()} />;
  const p = q.data.profile;
  return <><div className="mb-10 flex items-center gap-6"><label className="group relative block size-24 shrink-0 cursor-pointer overflow-hidden rounded-full bg-panel">{avatar && urls[avatar] ? <img src={urls[avatar]} alt="You" className="size-full object-cover" /> : <span className="grid size-full place-items-center font-serif text-4xl">{(p.display_name ?? "?")[0].toUpperCase()}</span>}<span className="absolute inset-x-0 bottom-0 bg-ink/75 py-1 text-center text-xs text-bg">Change</span><input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && photo.mutate(e.target.files[0])} /></label><PageHead title={p.display_name ?? t("profile")}>{plan ? `${plan.name} plan, ${items.length} of ${plan.limits.items} pieces` : null}</PageHead></div>
    <nav aria-label="More" className="scroller mb-12 flex gap-6 overflow-x-auto border-y border-line lg:hidden">{LINKS.map(([k, h]) => <Link key={h} href={h} className="flex min-h-12 items-center whitespace-nowrap">{t(k)}</Link>)}</nav>
    <div className="max-w-3xl"><ProfileForm key={q.dataUpdatedAt ? p.updated_at : "x"} me={q.data} sections={["you", "taste", "limits", "body"]} submit={t("save")} onDone={() => say("Saved. New looks will follow it.")} /></div></>;
}
