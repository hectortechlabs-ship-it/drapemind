"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useAction, useApi, useEntitlements, useItems, useLocale, useMe, useSigned, useStyling } from "@drapemind/api-client";
import { capital, translator } from "@drapemind/utilities";
import { colourName } from "@drapemind/recommendation-engine";
import { Dot } from "@/components/garment";
import { ProfileForm } from "@/components/profile-form";
import { PageHead, Problem, Skeleton } from "@/components/ui";
import { decode, draw, toBlob } from "@/lib/images";
import { fail, say } from "@/lib/store";
export default function Profile() {
  const api = useApi(), q = useMe(), t = translator(useLocale()), plan = useEntitlements().data, items = useItems(), avatar = q.data?.profile.avatar_path, urls = useSigned("profile-images", useMemo(() => [avatar], [avatar]));
  const photo = useAction(async (f: File) => { const path = await api.files.upload("profile-images", await toBlob(draw(await decode(f), 512))); await api.me.profile({ avatar_path: path }); if (avatar) await api.files.remove("profile-images", [avatar]); }, [["me"]], { onSuccess: () => say("Photo updated."), onError: fail });
  const taste = useStyling().prefs, styles = Object.entries(taste.aesthetics).filter(([, v]) => (v ?? 0) >= 0.3).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3).map(([k]) => k);
  if (q.isPending) return <Skeleton className="h-96" />; if (q.isError) return <Problem error={q.error} retry={() => q.refetch()} />;
  const p = q.data.profile;
  return <><div className="mb-10 flex items-center gap-6"><label className="group relative block size-24 shrink-0 cursor-pointer overflow-hidden rounded-full bg-panel">{avatar && urls[avatar] ? <img src={urls[avatar]} alt="You" className="size-full object-cover" /> : <span className="grid size-full place-items-center font-serif text-4xl">{(p.display_name ?? "?")[0].toUpperCase()}</span>}<span className="absolute inset-x-0 bottom-0 bg-ink/75 py-1 text-center text-xs text-bg">Change</span><input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && photo.mutate(e.target.files[0])} /></label><PageHead title={p.display_name ?? t("profile")}>{plan ? `${plan.name} plan, ${items.length} of ${plan.limits.items} pieces` : null}</PageHead></div>
    <section className="mb-12 max-w-3xl bg-sunken p-6"><h2 className="text-2xl">Your style so far</h2>{styles.length ? <><p className="mt-2">{capital(styles.join(", "))}</p>{taste.favouriteColours.length > 0 && <p className="mt-3 flex flex-wrap gap-4">{taste.favouriteColours.slice(0, 6).map((h) => <span key={h} className="flex items-center gap-2 text-sm"><Dot hex={h} />{colourName(h)}</span>)}</p>}<p className="mt-3 text-sm text-muted">Worked out from your clothes and what you tell us. It gets better as you wear and rate looks.</p></> : <p className="mt-2 text-muted">Add five of your own pieces and we will work out your style and colours. You do not need to choose them. <Link href="/app/wardrobe/add" className="text-ink underline underline-offset-4">{t("addClothes")}</Link></p>}</section>
    <div className="max-w-3xl"><ProfileForm key={q.dataUpdatedAt ? p.updated_at : "x"} me={q.data} submit={t("save")} onDone={() => say("Saved. New looks will follow it.")} /></div></>;
}
