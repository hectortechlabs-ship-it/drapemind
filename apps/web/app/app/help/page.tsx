"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useAction, useApi } from "@drapemind/api-client";
import { showDay } from "@drapemind/utilities";
import { ticketInput } from "@drapemind/validation";
import { Faq } from "@/components/faq";
import { Button, Field, Input, PageHead, Textarea } from "@/components/ui";
import { fail, say } from "@/lib/store";
export default function Help() {
  const api = useApi(), tickets = useQuery({ queryKey: ["tickets"], queryFn: api.social.tickets }).data ?? [], { register, handleSubmit, reset, formState: { errors: e } } = useForm<{ subject: string; message: string }>({ resolver: zodResolver(ticketInput) as never });
  const send = useAction((v: { subject: string; message: string }) => api.social.ticket(v.subject, v.message), [["tickets"]], { onSuccess: () => { reset(); say("Message sent. You can follow it below."); }, onError: fail });
  return <><PageHead title="Help" /><div className="grid gap-16 lg:grid-cols-2"><section><Faq /></section><section><h2 className="mb-5 text-3xl">Write to us</h2><form noValidate className="space-y-4" onSubmit={handleSubmit((v) => send.mutate(v))}><Field label="Subject" error={e.subject && "Three letters or more"}>{(p) => <Input {...p} {...register("subject")} />}</Field><Field label="What happened?" error={e.message && "Tell us a little more"}>{(p) => <Textarea {...p} rows={6} {...register("message")} />}</Field><Button type="submit" busy={send.isPending}>Send</Button></form>{tickets.length > 0 && <ul className="mt-10 divide-y divide-line border-y border-line">{tickets.map((x) => <li key={x.id} className="flex justify-between gap-4 py-3"><span>{x.subject}</span><span className="text-sm text-muted">{{ open: "Waiting", in_progress: "Being looked at", resolved: "Resolved" }[x.status]}, {showDay(x.created_at)}</span></li>)}</ul>}</section></div></>;
}
