"use client";
import { QUIZ_LOOKS } from "@drapemind/design-tokens";
import { useAction, useApi, useItems } from "@drapemind/api-client";
import type { Answer } from "@/components/quiz";
import { fail } from "./store";
export function useQuiz(after?: () => void) {
  const api = useApi(), items = useItems();
  return useAction(async (a: Answer[]) => { if (a.length) await api.me.quiz(a); return api.refreshStyle(items, QUIZ_LOOKS, "quiz"); }, [["me"], ["styling"], ["style-history"]], { onSuccess: after, onError: fail });
}
