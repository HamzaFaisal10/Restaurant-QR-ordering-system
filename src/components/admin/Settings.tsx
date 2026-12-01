"use client";
import { useState } from "react";
import { saveSettings, type SettingsInput } from "@/app/admin/actions";
import type { PaymentMethod } from "@/db/schema";
import { formatMoney } from "@/lib/util";
import { Btn, Card, Toggle, inputCls, labelCls, useAction } from "./kit";

const TZ = ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney", "Australia/Melbourne", "Asia/Karachi", "Asia/Dubai"];
const METHODS: { k: PaymentMethod; t: string; sub: string }[] = [
  { k: "card", t: "Card", sub: "Built-in card checkout · Stripe-ready" },
  { k: "counter", t: "Pay at the counter", sub: "Order is sent now and marked unpaid until staff confirm" },
  { k: "cash", t: "Cash to server", sub: "Server brings the bill to the table" },
  { k: "wallet", t: "JazzCash / Easypaisa at counter", sub: "Pakistan venues · shown as a counter option" },
];

export function Settings({ initial }: { initial: SettingsInput }) {
  const [s, setS] = useState(initial);
  const a = useAction();
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof SettingsInput>(k: K, v: SettingsInput[K]) => setS((x) => ({ ...x, [k]: v }));
  const dec = s.currency === "PKR" ? 0 : 2;
  const preset = (r: "intl" | "pk") =>
    setS((x) =>
      r === "pk"
        ? { ...x, region: "pk", currency: "PKR", timezone: "Asia/Karachi", taxName: "Sales tax", taxBp: 1500, pricesIncludeTax: false, serviceEnabled: false, tipsEnabled: false, paymentMethods: ["counter", "cash", "wallet", "card"], languages: ["en", "ur"] }
        : { ...x, region: "intl", currency: x.currency === "PKR" ? "GBP" : x.currency, timezone: x.timezone === "Asia/Karachi" ? "Europe/London" : x.timezone, taxName: "VAT", taxBp: 2000, pricesIncludeTax: true, tipsEnabled: true, paymentMethods: ["card", "counter", "cash"], languages: ["en"] }
    );
  const save = () =>
    a.run(
      () => saveSettings(s),
      () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }
    );
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-[30px] md:text-[34px]">Venue settings</h1>
        <div className="ms-auto flex items-center gap-3">
          {saved && <span className="text-[13.5px] font-semibold text-[#15803D]">Saved</span>}
          <Btn kind="primary" pending={a.pending} onClick={save}>
            Save changes
          </Btn>
        </div>
      </div>
      {a.error && <p className="mt-3 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-5 flex flex-wrap items-start gap-3.5">
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-3.5">
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Venue</div>
            <div className="mt-3 flex items-center gap-3.5">
              <span className="grid h-16 w-16 flex-none place-items-center rounded-2xl bg-espresso font-serif text-[22px] text-white">{s.logoText}</span>
              <span className="flex h-16 flex-1 items-end rounded-xl px-2 py-1.5 text-[11px] text-white" style={{ background: s.coverColor }}>
                Cover
              </span>
            </div>
            <div className="mt-3 flex gap-2.5">
              <label className={`${labelCls} flex-[1.4]`}>
                Name
                <input value={s.name} onChange={(e) => set("name", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
              <label className={`${labelCls} flex-1`}>
                Logo letters
                <input value={s.logoText} maxLength={4} onChange={(e) => set("logoText", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
            </div>
            <div className="mt-3 flex gap-2.5">
              <label className={`${labelCls} flex-1`}>
                Tagline
                <input value={s.tagline} onChange={(e) => set("tagline", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
              <label className={`${labelCls} w-[110px]`}>
                Cover colour
                <input type="color" value={s.coverColor} onChange={(e) => set("coverColor", e.target.value)} className={`${inputCls} mt-1.5 p-1`} />
              </label>
            </div>
            <label className={`${labelCls} mt-3`}>
              Cover photo URL (optional)
              <input value={s.coverPhoto ?? ""} onChange={(e) => set("coverPhoto", e.target.value || null)} className={`${inputCls} mt-1.5`} />
            </label>
            <div className="mt-3 flex gap-2.5">
              <label className={`${labelCls} flex-1`}>
                Wi-Fi name shown to guests
                <input value={s.wifi} onChange={(e) => set("wifi", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
              <label className={`${labelCls} flex-1`}>
                Phone
                <input value={s.phone} onChange={(e) => set("phone", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
            </div>
            <label className={`${labelCls} mt-3`}>
              Address
              <input value={s.address} onChange={(e) => set("address", e.target.value)} className={`${inputCls} mt-1.5`} />
            </label>
          </Card>
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Region</div>
            <div className="mt-3 flex gap-2.5">
              {(["intl", "pk"] as const).map((r) => (
                <button key={r} onClick={() => preset(r)} aria-pressed={s.region === r} className={`h-14 flex-1 rounded-xl border-[1.5px] text-[14px] font-semibold ${s.region === r ? "border-paprika shadow-[0_0_0_3px_#FDE7E9]" : "border-field"}`}>
                  {r === "intl" ? "International" : "Pakistan"}
                  <span className="block text-[12px] font-normal text-muted">{r === "intl" ? "Card first · GBP / USD / AUD / EUR" : "PKR · pay at counter first"}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2.5">
              <label className={`${labelCls} flex-1`}>
                Currency
                <select value={s.currency} onChange={(e) => set("currency", e.target.value)} className={`${inputCls} mt-1.5`}>
                  {["GBP", "USD", "AUD", "EUR", "PKR"].map((c) => (
                    <option key={c} value={c}>
                      {c} · {formatMoney(1250, c)}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${labelCls} flex-1`}>
                Time zone
                <select value={s.timezone} onChange={(e) => set("timezone", e.target.value)} className={`${inputCls} mt-1.5`}>
                  {TZ.map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-3 flex gap-2.5">
              <label className={`${labelCls} flex-[1.3]`}>
                Tax name on bill
                <input value={s.taxName} onChange={(e) => set("taxName", e.target.value)} className={`${inputCls} mt-1.5`} />
              </label>
              <label className={`${labelCls} flex-1`}>
                Tax %
                <input defaultValue={s.taxBp / 100} onBlur={(e) => set("taxBp", Math.round(parseFloat(e.target.value || "0") * 100))} className={`${inputCls} mt-1.5 font-mono`} />
              </label>
              <label className={`${labelCls} flex-[1.3]`}>
                Prices
                <select value={s.pricesIncludeTax ? "inc" : "exc"} onChange={(e) => set("pricesIncludeTax", e.target.value === "inc")} className={`${inputCls} mt-1.5`}>
                  <option value="inc">Include tax</option>
                  <option value="exc">Tax added at checkout</option>
                </select>
              </label>
            </div>
          </Card>
        </div>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-3.5">
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Charges &amp; tips</div>
            <div className="flex items-center gap-3 border-b border-line-2 py-3 text-[14px]">
              <span className="flex-1">
                Service charge
                <span className="block text-[12.5px] text-muted">Added to table orders, not pickup</span>
              </span>
              <input aria-label="Service charge percent" defaultValue={s.serviceBp / 100} onBlur={(e) => set("serviceBp", Math.round(parseFloat(e.target.value || "0") * 100))} className="h-[38px] w-[70px] rounded-[9px] border border-field px-2 font-mono text-[13.5px] font-semibold" />
              <span>%</span>
              <Toggle on={s.serviceEnabled} label="Service charge on" onChange={(v) => set("serviceEnabled", v)} />
            </div>
            <div className="flex items-center gap-3 py-3 text-[14px]">
              <span className="flex-1">
                Tips at checkout
                <span className="block text-[12.5px] text-muted">Options: {s.tipOptions.join("%, ")}%</span>
              </span>
              <input aria-label="Tip options" defaultValue={s.tipOptions.join(", ")} onBlur={(e) => set("tipOptions", e.target.value.split(/[,\s]+/).map(Number).filter((n) => n > 0))} className="h-[38px] w-[110px] rounded-[9px] border border-field px-2 font-mono text-[13.5px]" />
              <Toggle on={s.tipsEnabled} label="Tips on" onChange={(v) => set("tipsEnabled", v)} />
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Payment methods</div>
            {METHODS.map((m) => (
              <div key={m.k} className="flex items-center gap-3 border-b border-line-2 py-3 text-[14px] last:border-0">
                <span className="flex-1">
                  <b>{m.t}</b>
                  <span className="block text-[12.5px] text-muted">{m.sub}</span>
                </span>
                <Toggle on={s.paymentMethods.includes(m.k)} label={m.t} onChange={(v) => set("paymentMethods", v ? [...s.paymentMethods, m.k] : s.paymentMethods.filter((x) => x !== m.k))} />
              </div>
            ))}
          </Card>
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Pickup, loyalty &amp; languages</div>
            <div className="flex items-center gap-3 border-b border-line-2 py-3 text-[14px]">
              <span className="flex-1">
                Pickup orders
                <span className="block text-[12.5px] text-muted">Orders per 15-minute slot</span>
              </span>
              <input type="number" min={1} aria-label="Slot capacity" value={s.slotCapacity} onChange={(e) => set("slotCapacity", Number(e.target.value))} className="h-[38px] w-[64px] rounded-[9px] border border-field px-2 font-mono text-[13.5px]" />
              <Toggle on={s.pickupEnabled} label="Pickup on" onChange={(v) => set("pickupEnabled", v)} />
            </div>
            <div className="flex flex-wrap items-center gap-3 border-b border-line-2 py-3 text-[14px]">
              <span className="min-w-[160px] flex-1">
                Stamp card
                <span className="block text-[12.5px] text-muted">
                  {s.loyaltyTarget} stamps = {s.loyaltyReward}, min {formatMoney(s.loyaltyMinOrder, s.currency)}
                </span>
              </span>
              <input type="number" min={2} aria-label="Stamps needed" value={s.loyaltyTarget} onChange={(e) => set("loyaltyTarget", Number(e.target.value))} className="h-[38px] w-[60px] rounded-[9px] border border-field px-2 font-mono text-[13.5px]" />
              <input aria-label="Reward" value={s.loyaltyReward} onChange={(e) => set("loyaltyReward", e.target.value)} className="h-[38px] w-[140px] rounded-[9px] border border-field px-2 text-[13.5px]" />
              <input aria-label="Minimum order" defaultValue={(s.loyaltyMinOrder / 100).toFixed(dec)} onBlur={(e) => set("loyaltyMinOrder", Math.round(parseFloat(e.target.value || "0") * 100))} className="h-[38px] w-[80px] rounded-[9px] border border-field px-2 font-mono text-[13.5px]" />
              <Toggle on={s.loyaltyEnabled} label="Loyalty on" onChange={(v) => set("loyaltyEnabled", v)} />
            </div>
            <div className="flex items-center gap-3 py-3 text-[14px]">
              <span className="flex-1">
                Urdu menu <span className="urdu">اردو</span>
                <span className="block text-[12.5px] text-muted">Guests can switch to Urdu, right-to-left</span>
              </span>
              <Toggle on={s.languages.includes("ur")} label="Urdu menu" onChange={(v) => set("languages", v ? ["en", "ur"] : ["en"])} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
