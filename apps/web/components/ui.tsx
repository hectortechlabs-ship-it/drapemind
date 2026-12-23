"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Link from "next/link";
import { Dialog as D, Switch as S } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { useUi } from "@/lib/store";

export const cn = (...x: ClassValue[]) => twMerge(clsx(x));
const button = cva("inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap px-5 text-[.94rem] font-medium transition-[background,color,border-color,transform] duration-200 active:translate-y-px disabled:opacity-45 [&_svg]:size-[1.1em] [&_svg]:shrink-0", {
  variants: { kind: { solid: "bg-ink text-bg hover:bg-ink/85", gold: "bg-gold text-[#191919] hover:bg-gold/85", line: "border border-ink/25 hover:border-ink bg-transparent", quiet: "px-3 text-muted hover:text-ink", danger: "border border-rose-ink/50 text-rose-ink hover:bg-rose-ink hover:text-bg" }, size: { md: "", sm: "min-h-9 px-3.5 text-sm", icon: "size-11 p-0" } },
  defaultVariants: { kind: "solid", size: "md" },
});
type BProps = VariantProps<typeof button>;
export const Button = ({ kind, size, className, busy, children, disabled, ...p }: ComponentProps<"button"> & BProps & { busy?: boolean }) => (
  <button type="button" {...p} disabled={disabled || busy} aria-busy={busy} className={cn(button({ kind, size }), className)}>{children}{busy && <span aria-hidden className="size-1.5 animate-ping rounded-full bg-current" />}</button>
);
export const ButtonLink = ({ kind, size, className, ...p }: ComponentProps<typeof Link> & BProps) => <Link {...p} className={cn(button({ kind, size }), className)} />;

const control = "w-full min-h-11 border border-line bg-surface px-3 py-2 text-ink placeholder:text-muted/70 transition-colors hover:border-ink/40 focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 aria-invalid:border-rose-ink";
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input {...p} className={cn(control, className)} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea rows={3} {...p} className={cn(control, className)} />;
export const Select = ({ className, options, empty, ...p }: ComponentProps<"select"> & { options: readonly (string | readonly [string, string])[]; empty?: string }) => (
  <select {...p} className={cn(control, "pr-8", className)}>{empty !== undefined && <option value="">{empty}</option>}{options.map((o) => { const [v, l] = typeof o === "string" ? [o, o.charAt(0).toUpperCase() + o.slice(1).replace(/_/g, " ")] : o; return <option key={v} value={v}>{l}</option>; })}</select>
);
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: (id: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode; className?: string }) {
  const id = useId();
  return <div className={className}><label htmlFor={id} className="mb-1.5 block text-sm text-muted">{label}</label>{children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? id + "d" : undefined })}{(error || hint) && <p id={id + "d"} className={cn("mt-1 text-sm", error ? "text-rose-ink" : "text-muted")}>{error ?? hint}</p>}</div>;
}
export const Chip = ({ on, className, ...p }: ComponentProps<"button"> & { on?: boolean }) => <button type="button" aria-pressed={!!on} {...p} className={cn("inline-flex min-h-9 items-center gap-1.5 border px-3 text-sm transition-colors", on ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink/50", className)} />;
export function Chips<T extends string>({ options, value, onChange, labels, single }: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void; labels?: Partial<Record<T, string>>; single?: boolean }) {
  return <div className="flex flex-wrap gap-2">{options.map((o) => <Chip key={o} on={value.includes(o)} onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : single ? [o] : [...value, o])}>{labels?.[o] ?? o.charAt(0).toUpperCase() + o.slice(1).replace(/_/g, " ")}</Chip>)}</div>;
}
export const Switch = ({ label, hint, ...p }: ComponentProps<typeof S.Root> & { label: string; hint?: string }) => { const id = useId(); return (
  <div className="flex items-start justify-between gap-6 py-3"><label htmlFor={id}><span className="block">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</label>
    <S.Root id={id} {...p} className="relative mt-1 h-6 w-11 shrink-0 rounded-full bg-line transition-colors data-[state=checked]:bg-sage-ink"><S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-surface shadow-sm transition-transform data-[state=checked]:translate-x-[1.35rem]" /></S.Root></div>); };
export function Dialog({ open, onClose, title, description, children, wide }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  return <D.Root open={open} onOpenChange={(o) => !o && onClose()}><AnimatePresence>{open && <D.Portal forceMount>
    <D.Overlay asChild forceMount><motion.div className="fixed inset-0 z-50 bg-[#191919]/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /></D.Overlay>
    <D.Content asChild forceMount {...(description ? {} : { "aria-describedby": undefined })}><motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 0.9, 0.24, 1] }}
      className={cn("fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto bg-bg p-6 shadow-2xl sm:inset-0 sm:m-auto sm:h-fit sm:p-8", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
      <div className="mb-5 flex items-start justify-between gap-4"><div><D.Title className="text-3xl">{title}</D.Title>{description && <D.Description className="mt-2 text-muted">{description}</D.Description>}</div><D.Close className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center text-muted hover:text-ink" aria-label="Close"><X className="size-5" /></D.Close></div>
      {children}</motion.div></D.Content></D.Portal>}</AnimatePresence></D.Root>;
}
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn("skeleton", className)} />;
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => <div className="fabric border-y border-line px-6 py-14 sm:px-12"><h2 className="text-3xl">{title}</h2><div className="mt-3 max-w-prose text-muted">{children}</div>{action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}</div>;
export const Problem = ({ error, retry }: { error: unknown; retry?: () => void }) => <div role="alert" className="border-l-2 border-rose-ink bg-sunken p-5"><p>{error instanceof Error ? error.message : "This did not load."}</p>{retry && <Button kind="line" size="sm" className="mt-3" onClick={retry}>Try again</Button>}</div>;
export const Notice = ({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "sage" | "rose" }) => <div className={cn("border-l-2 bg-sunken px-4 py-3 text-[.94rem]", tone === "gold" ? "border-gold" : tone === "sage" ? "border-sage-ink" : "border-rose-ink")}>{children}</div>;
export const PageHead = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => <header className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><div className="max-w-2xl"><h1 className="title">{title}</h1>{children && <p className="mt-3 text-muted">{children}</p>}</div>{action && <div className="flex flex-wrap gap-2.5">{action}</div>}</header>;
export function Toaster() {
  const { toasts, dismiss } = useUi();
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex flex-col items-center gap-2 lg:bottom-8"><AnimatePresence>{toasts.map((t) => (
    <motion.div key={t.id} layout initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={cn("pointer-events-auto flex max-w-lg items-center gap-4 px-5 py-3 shadow-xl", t.tone === "error" ? "bg-rose-ink text-bg" : "bg-ink text-bg")}>
      <span>{t.text}</span>{t.action && <button className="font-medium text-gold underline underline-offset-4" onClick={() => { t.action!.run(); dismiss(t.id); }}>{t.action.label}</button>}</motion.div>))}</AnimatePresence></div>;
}
