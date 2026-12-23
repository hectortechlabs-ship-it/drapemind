import { createBrowserClient } from "@supabase/ssr";
import { timedFetch } from "@drapemind/api-client";
import type { Database, Db } from "@drapemind/database";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const configured = !!(SUPABASE_URL && SUPABASE_KEY);
let client: Db | null = null;
export const browserClient = (): Db => (client ??= createBrowserClient<Database>(SUPABASE_URL || "http://localhost", SUPABASE_KEY || "missing", { global: { fetch: timedFetch } }) as unknown as Db);
