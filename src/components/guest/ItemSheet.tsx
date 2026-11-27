"use client";
import { useMemo, useState } from "react";
import type { GuestItem } from "@/lib/guest-types";
import { formatMoney } from "@/lib/util";
import { FoodPhoto, Icon } from "../ui";
import { useT } from "./i18n";

export type SheetResult = { qty: number; modifierIds: string[]; modifierNames: string[]; unitPrice: number; notes: string };

export function ItemSheet({
  item,
  currency,
  initial,
  canOrder,
  onClose,
  onAdd,
}: {
  item: GuestItem;
  currency: string;
  initial?: { qty: number; modifierIds: string[]; notes: string };
  canOrder: boolean;
  onClose: () => void;
  onAdd: (r: SheetResult) => void;
}) {
  const { t, lang } = useT();
  const L = (en: string, ur: string | null) => (lang === "ur" && ur ? ur : en);
  const [qty, setQty] = useState(initial?.qty ?? 1);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [sel, setSel] = useState<Set<string>>(() => {
    if (initial) return new Set(initial.modifierIds);
    const s = new Set<string>();
    for (const g of item.groups) for (const o of g.options) if (o.isDefault && o.isAvailable) s.add(o.id);
    return s;
  });
  const [tried, setTried] = useState(false);

  const toggle = (gid: string, oid: string) => {
    const g = item.groups.find((x) => x.id === gid)!;
    setSel((prev) => {
      const next = new Set(prev);
      if (g.max === 1) {
        for (const o of g.options) next.delete(o.id);
        next.add(oid);
      } else if (next.has(oid)) next.delete(oid);
      else {
        const count = g.options.filter((o) => next.has(o.id)).length;
        if (count >= g.max) return prev;
        next.add(oid);
      }
      return next;
    });
  };

  const { unit, missing, names } = useMemo(() => {
    let unit = item.price;
    const names: string[] = [];
    const missing: string[] = [];
    for (const g of item.groups) {
      const chosen = g.options.filter((o) => sel.has(o.id));
      const min = g.required ? Math.max(1, g.min) : g.min;
      if (chosen.length < min) missing.push(g.id);
      for (const o of chosen) {
        unit += o.priceDelta;
        names.push(L(o.name, o.nameUr));
      }
    }
    return { unit, missing, names };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, item, lang]);

  const submit = () => {
    setTried(true);
    if (missing.length) {
      document.getElementById(`grp-${missing[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onAdd({ qty, modifierIds: [...sel], modifierNames: names, unitPrice: unit, notes: notes.trim() });
  };

  const priceLabel = (d: number) => (d === 0 ? "" : `${d > 0 ? "+" : "−"}${formatMoney(Math.abs(d), currency)}`);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label="Close" className="anim-fade absolute inset-0 bg-espresso/60" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={item.name} className="anim-sheet relative flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-white">
        <div className="overflow-y-auto pb-28">
          <div className="relative">
            <FoodPhoto src={item.photo} color={item.photoColor} alt={item.name} rounded="" className="h-52 w-full" />
            <span className="absolute top-2 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/80" />
            <button onClick={onClose} aria-label="Close" className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white/95 shadow">
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>
          <div className="px-5 pt-4">
            <h2 className="font-serif text-[26px] leading-tight">{L(item.name, item.nameUr)}</h2>
            {(item.description || item.descriptionUr) && <p className="mt-1 text-[14px] leading-snug text-muted">{L(item.description, item.descriptionUr)}</p>}
            {item.allergens.length > 0 && (
              <p className="mt-1 text-[12.5px] text-muted">
                {t.allergens}: {item.allergens.join(", ")}
              </p>
            )}
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-lg font-bold">{formatMoney(item.price, currency)}</span>
              {item.specialId && item.basePrice !== item.price && <span className="text-sm text-muted line-through">{formatMoney(item.basePrice, currency)}</span>}
            </div>

            {item.groups.map((g) => {
              const isMissing = tried && missing.includes(g.id);
              const count = g.options.filter((o) => sel.has(o.id)).length;
              return (
                <fieldset key={g.id} id={`grp-${g.id}`} className="mt-5">
                  <legend className="flex w-full items-center justify-between">
                    <span className="text-[15px] font-semibold">{L(g.name, g.nameUr)}</span>
                    {g.required ? (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${isMissing ? "bg-paprika text-white" : "bg-espresso text-white"}`}>
                        {t.required.toUpperCase()} · {g.max === 1 ? 1 : `${g.min}–${g.max}`}
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted">
                        {t.upTo} {g.max} {g.max > 1 && count > 0 ? `· ${count}/${g.max}` : ""}
                      </span>
                    )}
                  </legend>
                  {isMissing && <p className="mt-1 text-[12.5px] font-medium text-paprika-dark">{t.choose} 1</p>}
                  <div className="mt-1">
                    {g.options.map((o) => {
                      const on = sel.has(o.id);
                      const radio = g.max === 1;
                      return (
                        <label key={o.id} className={`flex min-h-12 cursor-pointer items-center gap-3 border-b border-line-2 py-2 text-[15px] ${!o.isAvailable ? "opacity-50" : ""}`}>
                          <input
                            type={radio ? "radio" : "checkbox"}
                            name={g.id}
                            className="sr-only"
                            checked={on}
                            disabled={!o.isAvailable}
                            onChange={() => toggle(g.id, o.id)}
                          />
                          <span
                            aria-hidden="true"
                            className={`grid h-5 w-5 flex-none place-items-center border-2 ${radio ? "rounded-full" : "rounded-md"} ${on ? "border-paprika bg-paprika" : "border-[#BDB6B1]"}`}
                          >
                            {on && (radio ? <span className="h-2 w-2 rounded-full bg-white" /> : <Icon name="check" className="h-3.5 w-3.5" stroke="#fff" />)}
                          </span>
                          <span className="flex-1">{L(o.name, o.nameUr)}</span>
                          <span className="num text-[14px] text-muted">{o.isAvailable ? priceLabel(o.priceDelta) : t.soldOut}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}

            <label className="mt-5 block text-[15px] font-semibold">
              {t.notesKitchen}
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={140}
                placeholder={t.notesPlaceholder}
                className="mt-1.5 block w-full rounded-xl border border-field px-3 py-3 text-[15px] font-normal outline-none focus:border-espresso"
              />
            </label>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-line-2 bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <div className="flex h-[52px] items-center rounded-2xl border border-field">
            <button aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-11 place-items-center">
              <Icon name="minus" className="h-4 w-4" />
            </button>
            <span className="num w-6 text-center font-mono font-bold" aria-label={t.quantity}>
              {qty}
            </span>
            <button aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid h-full w-11 place-items-center">
              <Icon name="plus" className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={submit}
            disabled={!canOrder || !item.available}
            className="flex h-[52px] flex-1 items-center justify-between rounded-2xl bg-paprika px-4 font-semibold text-white disabled:bg-[#E6E3DF] disabled:text-muted"
          >
            <span>{!item.available ? t.soldOut : !canOrder ? t.viewOnly : initial ? t.edit : t.addToCart}</span>
            {item.available && canOrder && <span className="num font-mono">{formatMoney(unit * qty, currency)}</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
