"use client";
import { Problem } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) { return <Problem error={error} retry={reset} />; }
