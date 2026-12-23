import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { createApi, timedFetch } from "@drapemind/api-client";
import type { Database, Db } from "@drapemind/database";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { AppState, Platform } from "react-native";

if (!globalThis.crypto?.randomUUID) globalThis.crypto = Object.assign(globalThis.crypto ?? {}, { randomUUID: Crypto.randomUUID, getRandomValues: Crypto.getRandomValues }) as Crypto;

export const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "", KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "", SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "";
export const configured = !!(URL_ && KEY);
export const authProviders = (process.env.EXPO_PUBLIC_AUTH_PROVIDERS ?? "").split(",").filter(Boolean);

const SIZE = 1800;
/** The keychain holds about 2 KB per entry and a session is larger, so it is stored in numbered parts. */
const secure = {
  async getItem(k: string) { const n = Number(await SecureStore.getItemAsync(`${k}.n`)); if (!n) return null; const parts = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(`${k}.${i}`))); return parts.includes(null) ? null : parts.join(""); },
  async setItem(k: string, v: string) { const old = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0, n = Math.ceil(v.length / SIZE); for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${k}.${i}`, v.slice(i * SIZE, (i + 1) * SIZE)); await SecureStore.setItemAsync(`${k}.n`, String(n)); for (let i = n; i < old; i++) await SecureStore.deleteItemAsync(`${k}.${i}`); },
  async removeItem(k: string) { const n = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0; await SecureStore.deleteItemAsync(`${k}.n`); for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(`${k}.${i}`); },
};
const storage = Platform.OS === "web" ? AsyncStorage : secure, AUTH_KEY = "drapemind-auth";
/** With no signal and an expired token, Supabase reports no session although the person never signed out. This is what is still stored. */
export const storedSession = async (): Promise<Session | null> => { try { const v = JSON.parse((await storage.getItem(AUTH_KEY)) ?? "null"); return v?.user?.id ? v : null; } catch { return null; } };
export const supabase = createClient<Database>(URL_ || "http://localhost", KEY || "missing", { global: { fetch: timedFetch }, auth: { storage, storageKey: AUTH_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" } });
export const api = createApi(supabase as unknown as Db);
AppState.addEventListener("change", (s) => { if (s === "active") void supabase.auth.startAutoRefresh(); else void supabase.auth.stopAutoRefresh(); });
