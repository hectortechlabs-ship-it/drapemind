import { credentials, signUp } from "@drapemind/validation";
import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { makeRedirectUri } from "@/redirect";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, View } from "react-native";
import { authProviders, SITE, supabase } from "@/supabase";
import { Btn, fail, Field, Note, Screen, T } from "@/ui";

type Mode = "in" | "up" | "forgot" | "phone";
const ok = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? "That email and password do not match." : r.error.message); };
export default function SignIn() {
  const fresh = useLocalSearchParams<{ new?: string }>().new === "1", [mode, setMode] = useState<Mode>(fresh ? "up" : "in"), [v, setV] = useState({ name: "", email: "", password: "", phone: "", code: "" }), [bad, setBad] = useState<Record<string, string>>({}), [busy, setBusy] = useState(""), [sent, setSent] = useState(""), set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const run = async (key: string, f: () => Promise<void>) => { setBusy(key); try { await f(); } catch (e) { fail(e); } finally { setBusy(""); } };
  const go = () => run("main", async () => {
    setBad({}); const r = mode === "up" ? signUp.safeParse(v) : mode === "in" ? credentials.safeParse(v) : null; if (r && !r.success) return setBad(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
    if (mode === "in") ok(await supabase.auth.signInWithPassword({ email: v.email.trim(), password: v.password }));
    if (mode === "up") { const x = await supabase.auth.signUp({ email: v.email.trim(), password: v.password, options: { data: { display_name: v.name.trim() }, emailRedirectTo: SITE ? `${SITE}/auth/callback` : undefined } }); ok(x); if (!x.data.session) { setSent("We sent you a link to confirm your email. Open it, then sign in here."); setMode("in"); } }
    if (mode === "forgot") { ok(await supabase.auth.resetPasswordForEmail(v.email.trim(), { redirectTo: SITE ? `${SITE}/auth/callback?next=/reset` : undefined })); setSent("If that address has an account, a reset link is on its way."); setMode("in"); }
    if (mode === "phone") { if (!sent) { ok(await supabase.auth.signInWithOtp({ phone: v.phone.trim() })); setSent("Enter the six digits we sent you."); } else ok(await supabase.auth.verifyOtp({ phone: v.phone.trim(), token: v.code.trim(), type: "sms" })); }
  });
  const google = () => run("google", async () => { const redirectTo = makeRedirectUri(), { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } }); if (error) throw error; const r = await WebBrowser.openAuthSessionAsync(data.url!, redirectTo); if (r.type !== "success") return; const code = new URL(r.url).searchParams.get("code"); if (!code) throw new Error("Google did not finish signing you in."); ok(await supabase.auth.exchangeCodeForSession(code)); });
  const apple = () => run("apple", async () => { const nonce = Crypto.randomUUID(), hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce); try { const c = await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL], nonce: hashed }); if (!c.identityToken) throw new Error("Apple did not finish signing you in."); ok(await supabase.auth.signInWithIdToken({ provider: "apple", token: c.identityToken, nonce })); } catch (e) { if ((e as { code?: string }).code !== "ERR_REQUEST_CANCELED") throw e; } });
  const title = { in: "Welcome back", up: "Create your account", forgot: "Reset your password", phone: "Sign in by phone" }[mode], to = (m: Mode) => { setMode(m); setSent(""); setBad({}); };
  return <Screen title={title}>{!!sent && <Note tone="sage">{sent}</Note>}
    {mode === "up" && <Field label="Your name" error={bad.name} value={v.name} onChangeText={set("name")} autoComplete="name" />}
    {mode === "phone" ? <><Field label="Phone number" hint="With the country code, such as +91" value={v.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" />{!!sent && <Field label="Code" value={v.code} onChangeText={set("code")} keyboardType="number-pad" autoComplete="sms-otp" maxLength={6} />}</> : <Field label="Email" error={bad.email} value={v.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />}
    {(mode === "in" || mode === "up") && <Field label="Password" error={bad.password} hint={mode === "up" ? "At least 8 characters" : undefined} value={v.password} onChangeText={set("password")} secureTextEntry autoCapitalize="none" autoComplete={mode === "up" ? "new-password" : "current-password"} />}
    <Btn busy={busy === "main"} onPress={go}>{{ in: "Sign in", up: "Create account", forgot: "Send the link", phone: sent ? "Sign in" : "Send a code" }[mode]}</Btn>
    <View className="mt-3 gap-3">{authProviders.includes("google") && <Btn kind="line" busy={busy === "google"} onPress={google}>Continue with Google</Btn>}{authProviders.includes("apple") && Platform.OS === "ios" && <Apple.AppleAuthenticationButton buttonType={Apple.AppleAuthenticationButtonType.CONTINUE} buttonStyle={Apple.AppleAuthenticationButtonStyle.BLACK} cornerRadius={0} style={{ height: 48 }} onPress={apple} />}{authProviders.includes("phone") && mode !== "phone" && <Btn kind="line" onPress={() => to("phone")}>Use a phone number</Btn>}</View>
    <View className="mt-4 items-start">{mode === "in" ? <><Btn kind="quiet" onPress={() => to("forgot")}>Forgot password?</Btn><Btn kind="quiet" onPress={() => to("up")}>Create an account</Btn></> : <Btn kind="quiet" onPress={() => to("in")}>Sign in instead</Btn>}</View>
    {mode === "up" && !!SITE && <T className="mt-4 text-sm text-muted">By creating an account you accept the <T className="text-sm underline" accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(`${SITE}/terms`)}>terms</T> and <T className="text-sm underline" accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(`${SITE}/privacy`)}>privacy policy</T>.</T>}</Screen>;
}
