import { create } from "zustand";
import { persist } from "zustand/middleware";
type Toast = { id: number; text: string; tone: "ok" | "error"; action?: { label: string; run: () => void } };
interface Ui {
  theme: "light" | "dark"; setTheme: (t: "light" | "dark") => void; deviceAi: boolean; setDeviceAi: (v: boolean) => void; view: "rail" | "grid" | "list"; setView: (v: "rail" | "grid" | "list") => void;
  toasts: Toast[]; toast: (text: string, tone?: Toast["tone"], action?: Toast["action"]) => void; dismiss: (id: number) => void; compare: string[]; toggleCompare: (id: string) => void; clearCompare: () => void;
}
let n = 0;
/** Interface state only. Everything that belongs to the person lives in Supabase. */
export const useUi = create<Ui>()(persist((set) => ({
  theme: "light", setTheme: (theme) => { document.documentElement.dataset.theme = theme; set({ theme }); }, deviceAi: false, setDeviceAi: (deviceAi) => set({ deviceAi }), view: "rail", setView: (view) => set({ view }),
  toasts: [], toast: (text, tone = "ok", action) => { const id = ++n; set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone, action }] })); setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), tone === "error" ? 7000 : 4200); },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), compare: [], toggleCompare: (id) => set((s) => ({ compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : [...s.compare, id].slice(-4) })), clearCompare: () => set({ compare: [] }),
}), { name: "drapemind-ui", partialize: ({ theme, deviceAi, view }) => ({ theme, deviceAi, view }) }));
export const say = (text: string) => useUi.getState().toast(text);
export const fail = (e: unknown) => useUi.getState().toast(e instanceof Error ? e.message : "Something went wrong. Please try again.", "error");
