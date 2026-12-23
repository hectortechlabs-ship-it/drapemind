import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { ApiProvider } from "@drapemind/api-client";
import type { Session } from "@supabase/supabase-js";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { clearOutbox, flush } from "./outbox";
import { api, storedSession, supabase } from "./supabase";
import { say } from "./ui";

const DAY = 864e5, client = new QueryClient({ defaultOptions: { queries: { gcTime: 14 * DAY, retry: 2, networkMode: "offlineFirst" } } });
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "drapemind-cache" }), Ctx = createContext<Session | null | undefined>(undefined);
onlineManager.setEventListener((set) => NetInfo.addEventListener((s) => set(s.isConnected !== false)));
AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
const send = () => void flush().then((n) => { if (n) { void client.invalidateQueries({ queryKey: ["items"] }); say(n === 1 ? "The piece you added offline is saved." : `${n} pieces you added offline are saved.`); } });
/** Undefined while the stored session is being read. */
export const useSession = () => useContext(Ctx);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<Session | null>();
  useEffect(() => {
    // Without a signal Supabase retries an expired session for half a minute. The saved wardrobe should not wait for that.
    const early = setTimeout(() => void storedSession().then((v) => { if (v) set((now) => now ?? v); }), 2000);
    void supabase.auth.getSession().then(async ({ data }) => { clearTimeout(early); set(data.session ?? await storedSession()); if (data.session) send(); });
    const { data } = supabase.auth.onAuthStateChange((e, next) => { if (next || e === "SIGNED_OUT") set(next); if (e === "SIGNED_OUT") { client.clear(); void AsyncStorage.removeItem("drapemind-cache"); } });
    const stop = NetInfo.addEventListener((n) => { if (n.isConnected) send(); }); return () => { clearTimeout(early); data.subscription.unsubscribe(); stop(); };
  }, []);
  // Signing out deletes the saved copy, so it always belongs to the person signed in here.
  if (s === undefined) return null;
  return <PersistQueryClientProvider onSuccess={() => void client.invalidateQueries()} client={client} persistOptions={{ persister, maxAge: 14 * DAY, buster: "1", dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === "success" && !["ai-status", "chat", "chats"].includes(String(q.queryKey[0])) } }}><ApiProvider api={api}><Ctx.Provider value={s}>{children}</Ctx.Provider></ApiProvider></PersistQueryClientProvider>;
}
export const signOut = async () => { clearOutbox(); await supabase.auth.signOut({ scope: "local" }); };
