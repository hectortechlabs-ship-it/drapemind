"use client";
import { useRouter } from "next/navigation";
import { useAction, useApi } from "@drapemind/api-client";
import { Hanger } from "@/components/garment";
import { Button } from "@/components/ui";
import { fail } from "@/lib/store";

/** One screen and no questions. Taste, colours and style are worked out from the clothes themselves. */
export default function Onboarding() {
  const api = useApi(), router = useRouter();
  const start = useAction(async (to: "/app" | "/app/wardrobe/add") => { if (to === "/app") await api.items.loadSamples(); await api.me.profile({ onboarded_at: new Date().toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }); return to; }, [["items"], ["me"], ["entitlements"]], { onSuccess: (to) => router.replace(to), onError: fail });
  return <div className="wrap max-w-2xl py-8"><span className="font-serif text-2xl">DrapeMind</span>
    <main id="main" className="pt-16"><Hanger className="mb-6 w-16 text-gold" /><h1 className="title">Show us your clothes. We do the rest.</h1>
      <p className="mt-5 max-w-prose text-lg text-muted">Two tops, two bottoms and one pair of shoes are enough for your first outfit. We learn your style and colours from what you wear, so there is nothing to fill in.</p>
      <div className="mt-9 flex flex-wrap gap-3"><Button busy={start.isPending && start.variables !== "/app"} disabled={start.isPending} onClick={() => start.mutate("/app/wardrobe/add")}>Add my clothes</Button><Button kind="line" busy={start.isPending && start.variables === "/app"} disabled={start.isPending} onClick={() => start.mutate("/app")}>Look around with a sample wardrobe</Button></div>
      <p className="mt-4 text-sm text-muted">The sample clothes are invented. You can remove them in Settings.</p></main></div>;
}
