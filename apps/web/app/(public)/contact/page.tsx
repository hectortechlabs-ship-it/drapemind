"use client";
import { useState } from "react";
import { useAction, useApi } from "@drapemind/api-client";
import { Page } from "@/components/prose";
import { Button, Field, Input, Notice, Textarea } from "@/components/ui";
export default function Contact() {
  const api = useApi(), [f, setF] = useState({ email: "", subject: "", message: "" }), [trap, setTrap] = useState(""), ok = /^\S+@\S+\.\S+$/.test(f.email) && f.subject.trim().length > 2 && f.message.trim().length > 4;
  const send = useAction(async () => { if (trap) return; const { data } = await api.sb.auth.getSession(); const { error } = await api.sb.from("support_tickets").insert({ ...f, owner_id: data.session?.user.id ?? null }); if (error) throw new Error("Your message could not be sent. Please try again in a minute."); });
  return <Page title="Write to us." lead="A person reads every message.">{send.isSuccess ? <Notice tone="sage">Your message is with us. We will answer at {f.email}.</Notice> : <form className="max-w-xl space-y-5" onSubmit={(e) => { e.preventDefault(); send.mutate(undefined); }}><Field label="Your email">{(p) => <Input {...p} type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field><Field label="Subject">{(p) => <Input {...p} required maxLength={160} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />}</Field><Field label="Message">{(p) => <Textarea {...p} rows={7} required maxLength={4000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />}</Field><input tabIndex={-1} aria-hidden autoComplete="off" className="absolute -left-[9999px]" value={trap} onChange={(e) => setTrap(e.target.value)} />{send.error && <Notice tone="rose">{send.error.message}</Notice>}<Button type="submit" disabled={!ok} busy={send.isPending}>Send</Button></form>}</Page>;
}
