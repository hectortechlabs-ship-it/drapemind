"use client";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useAction, useApi, useSigned, type Api } from "@drapemind/api-client";
import { Piece } from "@/components/garment";
import { Button, ButtonLink, Notice } from "@/components/ui";
export default function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params), api = useApi(), [signed, setSigned] = useState<boolean | null>(null), [look, setLook] = useState<Awaited<ReturnType<Api["items"]["shared"]>> | null>(null), [wardrobe, setWardrobe] = useState(false);
  useEffect(() => { void api.sb.auth.getSession().then(({ data }) => setSigned(!!data.session)); }, [api]);
  const accept = useAction(async () => { const r = await api.social.accept(token); if (r.wardrobe_id) { setWardrobe(true); return; } setLook(await api.items.shared({ outfit: r.outfit_id! })); });
  const urls = useSigned("wardrobe-thumbnails", useMemo(() => look?.items.map((g) => g.thumbnail) ?? [], [look])), next = `/invite/${token}`;
  return <main id="main" className="wrap max-w-2xl py-16"><Link href="/" className="font-serif text-2xl">DrapeMind</Link>{look ? <><h1 className="title mt-14">{look.name}</h1><ul className="fabric mt-8 grid grid-cols-2 gap-6 bg-panel/60 p-8 sm:grid-cols-3">{look.items.map((g) => <li key={g.id}><Piece item={g} url={urls[g.thumbnail ?? ""]} className="h-44 w-full" /><p className="mt-2 text-sm">{g.name}</p></li>)}</ul><ButtonLink className="mt-8" href="/app">Go to my wardrobe</ButtonLink></> : wardrobe ? <><h1 className="title mt-14">You can now dress together</h1><p className="mt-3 text-muted">Their wardrobe is under Shared styling.</p><ButtonLink className="mt-8" href="/app/shared">Open shared styling</ButtonLink></>
    : <><h1 className="title mt-14">Someone shared their clothes with you</h1><p className="mt-3 text-muted">Accept to see what they shared: names, colours and cut-out photos, and nothing else about them.</p><div className="mt-8 flex flex-wrap gap-3">{signed === false ? <><ButtonLink href={`/login?next=${encodeURIComponent(next)}`}>Sign in to see it</ButtonLink><ButtonLink kind="line" href={`/signup?next=${encodeURIComponent(next)}`}>Create account</ButtonLink></> : <Button busy={accept.isPending || signed === null} onClick={() => accept.mutate(undefined)}>Accept</Button>}</div>{accept.error && <div className="mt-6"><Notice tone="rose">{accept.error.message}</Notice></div>}</>}</main>;
}
