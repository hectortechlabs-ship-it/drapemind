import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
export type { Database, Json } from "./types";
export type Db = SupabaseClient<Database>;
type T = Database["public"]["Tables"];
export type Row<K extends keyof T> = T[K]["Row"];
export type Insert<K extends keyof T> = T[K]["Insert"];
export type Update<K extends keyof T> = T[K]["Update"];
