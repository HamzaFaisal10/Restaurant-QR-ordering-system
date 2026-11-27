"use client";
import { useState } from "react";
import { cardBrand, checkCard, SAMPLE_CARD } from "@/lib/card";
import { Icon } from "../ui";

export type CardState = { number: string; exp: string; cvc: string; name: string };
export const emptyCard: CardState = { number: "", exp: "", cvc: "", name: "" };

function fmtNumber(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 16);
  return d.replace(/(.{4})/g, "$1 ").trim();
}
function fmtExp(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)} / ${d.slice(2)}`;
}

/**
 * Card fields stay in the browser. validateCard() returns only brand + last four,
 * which is all the server ever receives.
 */
export function validateCard(c: CardState) {
  const res = checkCard(c.number, c.exp, c.cvc);
  if (!res.ok) return res;
  return { ok: true as const, last4: c.number.replace(/\D/g, "").slice(-4), brand: cardBrand(c.number) };
}

function BrandChip({ brand, active }: { brand: string; active: boolean }) {
  const styles: Record<string, string> = {
    Visa: "text-[#1A1F71] italic font-extrabold tracking-tight",
    Mastercard: "text-[#231A17] font-bold",
    Amex: "text-[#1F72CD] font-extrabold",
  };
  return (
    <span className={`rounded-md border px-1.5 py-0.5 text-[10.5px] transition ${active ? "border-espresso bg-white" : "border-line bg-white opacity-45"} ${styles[brand]}`}>
      {brand === "Mastercard" ? (
        <span className="inline-flex items-center gap-0.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#EB001B]" />
          <span className="-ml-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#F79E1B]/90" />
        </span>
      ) : (
        brand.toUpperCase()
      )}
    </span>
  );
}

export function CardForm({ value, onChange, error }: { value: CardState; onChange: (v: CardState) => void; error?: { field?: string; message: string } | null }) {
  const brand = value.number ? cardBrand(value.number) : "";
  const [touched, setTouched] = useState(false);
  const field = (name: keyof CardState) =>
    `block w-full rounded-xl border bg-white px-3 py-3 text-[15px] outline-none focus:border-espresso ${error?.field === name ? "border-paprika" : "border-field"}`;
  return (
    <div className="rounded-2xl border border-field bg-[#FAFAF9] p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-ink-2">Card details</span>
        <span className="flex gap-1">
          <BrandChip brand="Visa" active={brand === "Visa"} />
          <BrandChip brand="Mastercard" active={brand === "Mastercard"} />
          <BrandChip brand="Amex" active={brand === "Amex"} />
        </span>
      </div>
      <label className="mt-2.5 block text-[12.5px] font-medium text-ink-2">
        Card number
        <div className="relative mt-1">
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="1234 5678 9012 3456"
            value={value.number}
            onBlur={() => setTouched(true)}
            onChange={(e) => onChange({ ...value, number: fmtNumber(e.target.value) })}
            className={`${field("number")} num pr-10 font-mono tracking-wide`}
          />
          <Icon name="lock" className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-faint" />
        </div>
      </label>
      <div className="mt-2.5 flex gap-2.5">
        <label className="flex-1 text-[12.5px] font-medium text-ink-2">
          Expiry
          <input
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM / YY"
            value={value.exp}
            onChange={(e) => onChange({ ...value, exp: fmtExp(e.target.value) })}
            className={`${field("exp")} num mt-1 font-mono`}
          />
        </label>
        <label className="flex-1 text-[12.5px] font-medium text-ink-2">
          Security code
          <input
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder="CVC"
            maxLength={4}
            value={value.cvc}
            onChange={(e) => onChange({ ...value, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })}
            className={`${field("cvc")} num mt-1 font-mono`}
          />
        </label>
      </div>
      <label className="mt-2.5 block text-[12.5px] font-medium text-ink-2">
        Name on card
        <input
          autoComplete="cc-name"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          className={`${field("name")} mt-1`}
        />
      </label>
      {error && <p className="mt-2 rounded-lg bg-paprika-soft px-3 py-2 text-[13px] font-medium text-paprika-dark">{error.message}</p>}
      <div className="mt-2.5 flex items-start gap-2 text-[12.5px] leading-snug text-muted">
        <Icon name="shield" className="mt-0.5 h-4 w-4 flex-none" />
        <span>
          No charge is made. Use <span className="num font-mono text-ink-2">4242 4242 4242 4242</span> with any future date.{" "}
          <button
            type="button"
            className="font-semibold text-paprika underline-offset-2 hover:underline"
            onClick={() => {
              const y = String((new Date().getFullYear() + 2) % 100).padStart(2, "0");
              onChange({ number: fmtNumber(SAMPLE_CARD), exp: `12 / ${y}`, cvc: "123", name: value.name || "Alex Morgan" });
              setTouched(true);
            }}
          >
            Fill it in
          </button>
        </span>
      </div>
      {touched && value.number && value.number.replace(/\D/g, "").length < 15 && !error && (
        <p className="mt-1 text-[12px] text-muted">Card numbers are 15–16 digits.</p>
      )}
    </div>
  );
}
