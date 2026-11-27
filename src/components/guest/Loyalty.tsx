"use client";
import { useEffect, useState } from "react";
import { formatMoney, fmtDate } from "@/lib/util";
import { Icon, Spinner } from "../ui";

type Data = { stamps: number; redeemed: number; target: number; reward: string; minOrder: number; history: { code: string; createdAt: string; type: string; total: number }[] };

export function LoyaltyCard({ venue }: { venue: { slug: string; name: string; currency: string; timezone: string; region: string } }) {
  const [phone, setPhone] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem("tt-details") || "{}");
      if (d.phone) {
        setPhone(d.phone);
        lookup(d.phone);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lookup = async (p = phone) => {
    setErr(null);
    setBusy(true);
    const r = await fetch(`/api/loyalty?venue=${venue.slug}&phone=${encodeURIComponent(p.trim())}`, { cache: "no-store" });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error);
    setData(j);
  };
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white px-4 pb-10">
      <div className="flex items-center gap-2.5 pt-4 pb-2">
        <button onClick={() => history.back()} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-xl bg-stone">
          <Icon name="back" className="h-[18px] w-[18px]" />
        </button>
        <h1 className="font-serif text-[26px]">Your stamp card</h1>
      </div>
      {!data ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup();
          }}
          className="mt-4"
        >
          <p className="text-[15px] text-ink-2">Enter the mobile number you used when ordering at {venue.name}.</p>
          <label className="mt-4 block text-[13.5px] font-semibold">
            Mobile number
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder={venue.region === "pk" ? "0300 1234567" : "07700 900123"} className="num mt-1.5 block w-full rounded-xl border border-field px-3 py-3 text-[15px] outline-none focus:border-espresso" />
          </label>
          {err && <p className="mt-2 text-[13.5px] text-paprika-dark">{err}</p>}
          <button className="mt-4 flex h-[52px] w-full items-center justify-center rounded-2xl bg-paprika font-semibold text-white">{busy ? <Spinner /> : "Show my card"}</button>
        </form>
      ) : (
        <>
          <div className="mt-2.5 rounded-[22px] bg-espresso p-[22px] text-white">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-serif text-[22px]">{venue.name}</div>
                <div className="num mt-0.5 text-[12.5px] text-[#C9C1BC]">Stamp card · •••• {phone.replace(/\D/g, "").slice(-3)}</div>
              </div>
              <div className="num font-mono text-[28px] font-bold">
                {data.stamps}
                <span className="text-[16px] text-[#C9C1BC]">/{data.target}</span>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-5 gap-3">
              {Array.from({ length: data.target }).map((_, i) => {
                const last = i === data.target - 1;
                const on = i < data.stamps;
                return (
                  <span key={i} className={`grid aspect-square place-items-center rounded-full ${on ? "bg-paprika" : last ? "bg-paprika-soft" : "border-2 border-dashed border-[#7A6A63]"}`}>
                    {on ? <Icon name="check" className="h-5 w-5" stroke="#fff" /> : last ? <Icon name="star" className="h-5 w-5" stroke="#A81D2F" /> : null}
                  </span>
                );
              })}
            </div>
            <p className="mt-5 text-[14px] text-[#E7E2DE]">
              {data.target - data.stamps} more {data.target - data.stamps === 1 ? "visit" : "visits"} to {data.reward}. One stamp per order over {formatMoney(data.minOrder, venue.currency)}.
            </p>
            {data.redeemed > 0 && <p className="mt-1 text-[12.5px] text-[#C9C1BC]">Rewards earned so far: {data.redeemed}</p>}
          </div>
          <div className="mt-5 font-semibold">Recent stamps</div>
          {data.history.length ? (
            data.history.map((h) => (
              <div key={h.code + h.createdAt} className="flex justify-between border-b border-line-2 py-3 text-[14px]">
                <span>
                  {fmtDate(h.createdAt, venue.timezone, { day: "numeric", month: "short" })} · {h.type === "pickup" ? "Pickup" : "Table"} · {formatMoney(h.total, venue.currency)}
                </span>
                <span className="font-semibold text-[#15803D]">+1 stamp</span>
              </div>
            ))
          ) : (
            <p className="mt-2 text-[14px] text-muted">No stamps yet. Add your number at checkout on your next order.</p>
          )}
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">Your card is linked to your mobile number. No app or password needed.</p>
          <button onClick={() => setData(null)} className="mt-4 text-[14px] font-semibold text-paprika">
            Use a different number
          </button>
        </>
      )}
    </div>
  );
}
