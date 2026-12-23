"use client";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, ApiProvider, createApi } from "@drapemind/api-client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase";
import { Toaster } from "./ui";
export function Providers({ children }: { children: React.ReactNode }) {
  const [api] = useState(() => createApi(browserClient()));
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.code !== "DB") } } }));
  useEffect(() => { let last: string | undefined; const { data } = api.sb.auth.onAuthStateChange((_e, s) => { if (last !== undefined && last !== s?.user.id) qc.clear(); last = s?.user.id ?? ""; }); return () => data.subscription.unsubscribe(); }, [api, qc]);
  return <QueryClientProvider client={qc}><ApiProvider api={api}><MotionConfig reducedMotion="user">{children}<Toaster /></MotionConfig></ApiProvider></QueryClientProvider>;
}
