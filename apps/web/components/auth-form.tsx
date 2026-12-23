"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { credentials, signUp } from "@drapemind/validation";
import { useApi } from "@drapemind/api-client";
import { configured } from "@/lib/supabase";
import { Button, Field, Input, Notice } from "./ui";

const providers = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "").split(",").filter((p): p is "google" | "apple" | "phone" => ["google", "apple", "phone"].includes(p));
const safe = (n: string | null) => (n?.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : "/app");
type Values = { email: string; password: string; name?: string };
export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const { sb } = useApi(), router = useRouter(), params = useSearchParams(), next = safe(params.get("next"));
  const [problem, setProblem] = useState(params.get("problem") === "link" ? "That link has expired or was already used. Sign in, or ask for a new one." : ""), [sent, setSent] = useState("");
  const f = useForm<Values>({ resolver: zodResolver(mode === "up" ? signUp : credentials) as never }), e = f.formState.errors;
  const back = (to: string) => `${location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const submit = f.handleSubmit(async (v) => {
    setProblem("");
    if (mode === "in") { const { error } = await sb.auth.signInWithPassword(v); if (error) return setProblem(error.code === "email_not_confirmed" ? "Confirm your email first. The link is in your inbox." : error.code === "invalid_credentials" ? "That email and password do not match." : error.message); router.replace(next); router.refresh(); return; }
    const { data, error } = await sb.auth.signUp({ email: v.email, password: v.password, options: { data: { display_name: v.name }, emailRedirectTo: back("/onboarding") } });
    if (error) return setProblem(error.message);
    if (data.session) { router.replace(next === "/app" ? "/onboarding" : next); router.refresh(); } else setSent(v.email);
  });
  if (sent) return <><h1 className="text-4xl">Check your inbox</h1><p className="mt-4 text-muted">We sent a confirmation link to {sent}. Open it on this device to finish.</p><Button kind="line" className="mt-6" onClick={async () => { const { error } = await sb.auth.resend({ type: "signup", email: sent, options: { emailRedirectTo: back("/onboarding") } }); setProblem(error?.message ?? "Sent again."); }}>Send it again</Button>{problem && <p role="status" className="mt-3 text-sm">{problem}</p>}</>;
  return <><h1 className="text-4xl">{mode === "in" ? "Welcome back" : "Start with what you own"}</h1>
    {!configured && <div className="mt-6"><Notice tone="rose">Supabase is not configured for this deployment, so accounts are switched off.</Notice></div>}
    <form onSubmit={submit} noValidate className="mt-8 space-y-5">
      {mode === "up" && <Field label="Your name" error={e.name?.message}>{(p) => <Input {...p} autoComplete="name" {...f.register("name")} />}</Field>}
      <Field label="Email" error={e.email?.message}>{(p) => <Input {...p} type="email" autoComplete="email" {...f.register("email")} />}</Field>
      <Field label="Password" error={e.password?.message} hint={mode === "up" ? "At least 8 characters" : undefined}>{(p) => <Input {...p} type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} {...f.register("password")} />}</Field>
      {problem && <p role="alert" className="text-rose-ink">{problem}</p>}
      <Button type="submit" className="w-full" busy={f.formState.isSubmitting} disabled={!configured}>{mode === "in" ? "Sign in" : "Create account"}</Button></form>
    {providers.filter((p) => p !== "phone").map((p) => <Button key={p} kind="line" className="mt-3 w-full" onClick={async () => { const { error } = await sb.auth.signInWithOAuth({ provider: p as "google" | "apple", options: { redirectTo: back(next) } }); if (error) setProblem(error.message); }}>Continue with {p === "google" ? "Google" : "Apple"}</Button>)}
    {providers.includes("phone") && <PhoneSignIn onDone={() => { router.replace(next); router.refresh(); }} />}
    <p className="mt-8 text-muted">{mode === "in" ? <>New here? <Link className="text-ink underline underline-offset-4" href="/signup">Create an account</Link><br /><Link className="text-ink underline underline-offset-4" href="/forgot">Forgot password?</Link></> : <>By creating an account you accept the <Link className="underline" href="/terms">terms</Link> and <Link className="underline" href="/privacy">privacy policy</Link>. Already have one? <Link className="text-ink underline underline-offset-4" href="/login">Sign in</Link></>}</p></>;
}
function PhoneSignIn({ onDone }: { onDone: () => void }) {
  const { sb } = useApi(), [phone, setPhone] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState(false), [msg, setMsg] = useState("");
  const go = async () => { const { error } = sent ? await sb.auth.verifyOtp({ phone, token: code, type: "sms" }) : await sb.auth.signInWithOtp({ phone }); if (error) return setMsg(error.message); if (sent) onDone(); else { setSent(true); setMsg("Code sent."); } };
  return <div className="mt-6 space-y-3 border-t border-line pt-6"><Field label={sent ? "Code from the text message" : "Or use your phone number"} hint={sent ? undefined : "With country code, like +91…"}>{(p) => sent ? <Input {...p} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} /> : <Input {...p} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field><Button kind="line" className="w-full" onClick={go}>{sent ? "Verify code" : "Send code"}</Button>{msg && <p role="status" className="text-sm">{msg}</p>}</div>;
}
export function ForgotForm() {
  const { sb } = useApi(), [email, setEmail] = useState(""), [msg, setMsg] = useState("");
  return <><h1 className="text-4xl">Reset your password</h1><form className="mt-8 space-y-5" onSubmit={async (e) => { e.preventDefault(); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset` }); setMsg(error ? error.message : "If that address has an account, a reset link is on its way."); }}><Field label="Email">{(p) => <Input {...p} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field><Button type="submit" className="w-full">Send reset link</Button>{msg && <p role="status">{msg}</p>}</form><Link href="/login" className="mt-8 inline-block underline underline-offset-4">Back to sign in</Link></>;
}
export function ResetForm() {
  const { sb } = useApi(), router = useRouter(), [pw, setPw] = useState(""), [msg, setMsg] = useState("");
  return <><h1 className="text-4xl">Choose a new password</h1><form className="mt-8 space-y-5" onSubmit={async (e) => { e.preventDefault(); if (pw.length < 8) return setMsg("Use at least 8 characters."); const { error } = await sb.auth.updateUser({ password: pw }); if (error) return setMsg(error.message); router.replace("/app"); }}><Field label="New password" hint="At least 8 characters">{(p) => <Input {...p} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field><Button type="submit" className="w-full">Save password</Button>{msg && <p role="alert" className="text-rose-ink">{msg}</p>}</form></>;
}
