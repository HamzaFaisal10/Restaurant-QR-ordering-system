"use client";
import { useState, useTransition } from "react";
import { Spinner } from "../ui";

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-[30px] leading-tight md:text-[34px]">{title}</h1>
        {sub && <div className="mt-0.5 text-[14px] text-muted">{sub}</div>}
      </div>
      {children && <div className="ms-auto flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`min-w-0 rounded-2xl border border-line bg-white ${className}`}>{children}</div>;
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[26px] w-11 flex-none rounded-full transition ${on ? "bg-ok" : "bg-[#C9C1BC]"} disabled:opacity-50`}
    >
      <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[21px]" : "left-[3px]"}`} />
    </button>
  );
}

/** Calls a server action, shows pending state; returns its error string if any. */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string } | void>, after?: () => void) =>
    start(async () => {
      setError(null);
      try {
        const r = await fn();
        if (r && r.error) setError(r.error);
        else after?.();
      } catch (e) {
        setError((e as Error).message || "Something went wrong");
      }
    });
  return { pending, error, run, setError };
}

export function Btn({
  children,
  kind = "ghost",
  pending,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "dark" | "ghost" | "soft"; pending?: boolean }) {
  const k = {
    primary: "bg-paprika text-white border-paprika",
    dark: "bg-espresso text-white border-espresso",
    ghost: "bg-white text-espresso border-field",
    soft: "bg-stone text-espresso border-stone",
  }[kind];
  return (
    <button {...rest} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-[14px] font-semibold disabled:opacity-60 ${k} ${className}`}>
      {pending && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export const inputCls = "block h-11 w-full rounded-[10px] border border-field bg-white px-3 text-[14.5px] outline-none focus:border-espresso";
export const labelCls = "block text-[13px] font-semibold text-ink-2";

export function Pill({ children, tone = "stone" }: { children: React.ReactNode; tone?: "stone" | "green" | "amber" | "red" | "sky" | "dark" | "paprika" }) {
  const t = {
    stone: "bg-stone text-ink-2",
    green: "bg-[#DCFCE7] text-[#166534]",
    amber: "bg-[#FEF3C7] text-[#92400E]",
    red: "bg-[#FEE2E2] text-[#991B1B]",
    sky: "bg-[#E0F2FE] text-[#075985]",
    dark: "bg-espresso text-white",
    paprika: "bg-paprika-soft text-paprika-dark",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${t}`}>{children}</span>;
}
