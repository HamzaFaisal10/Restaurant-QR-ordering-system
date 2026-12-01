"use client";
import { useEffect, useRef, useState } from "react";
import type { Tracking } from "@/lib/tracking";
import { formatMoney, fmtTime } from "@/lib/util";
import { Icon, Spinner, useNow, usePoll } from "../ui";
import { CardForm, emptyCard, validateCard, type CardState } from "./CardForm";

const REASONS = ["Water", "Cutlery", "Question about the menu", "Something else"];

export function TrackingView({ initial, k }: { initial: Tracking; k: string }) {
  const { data, refresh } = usePoll<Tracking>(`/api/orders/${initial.order.id}?k=${k}`, 3000, initial);
  const d = data ?? initial;
  const { order, venue, lines, table } = d;
  const money = (v: number) => formatMoney(v, venue.currency);
  const now = useNow(1000, initial.serverTime);
  const [assist, setAssist] = useState<null | "waiter" | "bill">(null);
  const prevStatus = useRef(order.status);
  const [notify, setNotify] = useState<"idle" | "on" | "denied">("idle");

  useEffect(() => {
    if (prevStatus.current !== order.status && order.status === "ready") {
      try {
        navigator.vibrate?.([200, 100, 200]);
        if (notify === "on" && "Notification" in window) new Notification(`${venue.name}: your order is ready`, { body: order.type === "pickup" ? `Pickup number ${order.code}` : "It's on its way to your table." });
      } catch {}
    }
    prevStatus.current = order.status;
  }, [order.status, notify, venue.name, order.code, order.type]);

  const steps =
    order.type === "pickup"
      ? [
          { key: "placed", label: "Order placed" },
          { key: "preparing", label: "Preparing" },
          { key: "ready", label: "Ready for pickup" },
          { key: "collected", label: "Collected" },
        ]
      : [
          { key: "placed", label: "Order placed" },
          { key: "preparing", label: "Preparing" },
          { key: "ready", label: "Ready" },
          { key: "served", label: "Served at your table" },
        ];
  const rank: Record<string, number> = { placed: 0, accepted: 0, preparing: 1, ready: 2, served: 3, collected: 3, cancelled: -1 };
  const cur = rank[order.status] ?? 0;
  const etaMs = new Date(order.etaAt).getTime() - now;
  const etaMin = Math.max(1, Math.ceil(etaMs / 60000));
  const title =
    order.status === "cancelled"
      ? "This order was cancelled"
      : cur === 0
        ? "Order received"
        : cur === 1
          ? "Your food is being prepared"
          : cur === 2
            ? order.type === "pickup"
              ? "Ready for pickup"
              : "Ready, coming to your table"
            : order.type === "pickup"
              ? "Collected. Enjoy!"
              : "Enjoy your meal!";

  const enableNotify = async () => {
    if (!("Notification" in window)) return setNotify("denied");
    const p = await Notification.requestPermission();
    setNotify(p === "granted" ? "on" : "denied");
  };

  if (order.type === "pickup") {
    return (
      <div className="mx-auto min-h-dvh max-w-[480px] bg-espresso text-white">
        <div className="px-[22px] pt-7">
          <div className="flex items-center justify-between">
            <span className="font-serif text-[20px]">{venue.name}</span>
            <span className="text-[12px] text-[#C9C1BC]">Pickup</span>
          </div>
          {order.paymentStatus === "paid" && order.paymentMethod === "card" && cur < 2 && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#1F3A2A] px-3.5 py-2.5 text-[13.5px] text-[#BBF7D0]">
              <Icon name="check" className="h-4 w-4" />
              Payment received · {money(order.total)} by {order.cardBrand} ••{order.cardLast4}
            </div>
          )}
          <div className="mt-8 text-[13px] font-semibold tracking-wider text-[#C9C1BC]">YOUR PICKUP NUMBER</div>
          <div className="num mt-1.5 font-mono text-[84px] leading-none font-bold">{order.code}</div>
          <h1 className="mt-5 font-serif text-[34px] leading-[1.1]">{title}</h1>
          <p className="mt-2 text-[15px] text-[#E7E2DE]">
            {cur >= 2
              ? `Show this number at the counter${order.customerName ? `, ${order.customerName}` : ""}.`
              : `Ready around ${fmtTime(order.pickupAt ?? order.etaAt, venue.timezone)}${etaMs > 0 ? ` · about ${etaMin} min` : ""}.`}
          </p>
          <div className="mt-6 flex gap-1.5">
            {steps.map((s, i) => (
              <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= cur ? "bg-ok" : "bg-[#5A4A44]"}`} />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11.5px] text-[#C9C1BC]">
            {steps.map((s, i) => (
              <span key={s.key} className={i === cur ? "font-semibold text-[#86EFAC]" : ""}>
                {s.label}
              </span>
            ))}
          </div>
          {notify !== "on" && cur < 2 && (
            <button onClick={enableNotify} className="mt-5 flex items-center gap-2 text-[13.5px] font-semibold text-[#FCA5A5]">
              <Icon name="bell" className="h-4 w-4" />
              {notify === "denied" ? "Notifications are blocked on this phone. Keep this page open." : "Notify me when it's ready"}
            </button>
          )}
        </div>
        <div className="mt-8 rounded-t-3xl bg-white px-[22px] pt-5 pb-8 text-espresso">
          <Summary d={d} money={money} />
          <div className="mt-4 flex items-start gap-2.5 text-[13px] text-ink-2">
            <Icon name="pin" className="mt-0.5 h-4 w-4 flex-none" />
            {venue.address}
          </div>
          {d.loyalty && <LoyaltyStrip l={d.loyalty} slug={venue.slug} light />}
          <a href={`/v/${venue.slug}/pickup`} className="mt-4 flex h-[52px] items-center justify-center rounded-2xl bg-stone font-semibold">
            Order again
          </a>
        </div>
      </div>
    );
  }

  const unpaid = d.tableOrders.filter((o) => o.paymentStatus === "unpaid");
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white pb-28">
      {order.paymentStatus === "paid" && order.paymentMethod === "card" ? (
        <div className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-[#E8F7EE] px-3.5 py-3 text-[13.5px] font-medium text-[#14532D]">
          <Icon name="check" className="h-[18px] w-[18px]" stroke="#15803D" />
          Payment received · {money(order.total)} by {order.cardBrand} ••{order.cardLast4}
        </div>
      ) : order.paymentStatus === "unpaid" ? (
        <div className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-stone px-3.5 py-3 text-[13.5px] font-medium text-ink-2">
          <Icon name="bag" className="h-[18px] w-[18px]" />
          {order.paymentMethod === "cash" ? "Pay your server in cash" : "Pay at the counter before you leave"} · {money(order.total)}
        </div>
      ) : null}
      <div className="px-5 pt-4">
        <div className="text-[13px] text-muted">
          Order <span className="num font-mono font-bold text-espresso">#{order.code}</span>
          {table && (
            <>
              {" "}
              · Table <span className="num">{table.label}</span> · {table.area}
            </>
          )}
        </div>
        <h1 className="mt-1.5 font-serif text-[32px] leading-[1.1]">{title}</h1>
        {cur < 2 && order.status !== "cancelled" && (
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="num font-mono text-[28px] font-bold text-paprika">{etaMs > 0 ? `${etaMin} min` : "Any minute"}</span>
            <span className="text-[14px] text-muted">estimated, around {fmtTime(order.etaAt, venue.timezone)}</span>
          </div>
        )}
      </div>

      <ol className="px-5 pt-5">
        {steps.map((s, i) => {
          const done = i < cur;
          const now = i === cur;
          return (
            <li key={s.key} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <span
                  className={`grid h-7 w-7 place-items-center rounded-full ${done ? "bg-espresso" : now ? "bg-paprika shadow-[0_0_0_6px_#FDE7E9]" : "border-2 border-field"}`}
                >
                  {done ? <Icon name="check" className="h-3.5 w-3.5" stroke="#fff" /> : now ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
                </span>
                {i < steps.length - 1 && <span className={`h-7 w-0.5 ${i < cur ? "bg-espresso" : "bg-field"}`} />}
              </div>
              <div className="pt-0.5">
                <div className={`font-semibold ${i > cur ? "text-muted" : ""} ${now ? "font-bold" : ""}`}>{s.label}</div>
                {i === 0 && <div className="text-[12.5px] text-muted">{fmtTime(order.createdAt, venue.timezone)}</div>}
                {now && i === 1 && (
                  <div className="text-[12.5px] text-muted">{d.stations.map((s) => `${s.name}: ${s.state === "ready" || s.state === "served" ? "ready" : s.state === "new" ? "queued" : "cooking"}`).join(" · ")}</div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {table && (
        <div className="flex gap-2.5 px-4 pt-5">
          <button onClick={() => setAssist("waiter")} className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-field font-semibold">
            <Icon name="bell" className="h-[18px] w-[18px]" />
            Call waiter
          </button>
          <button onClick={() => setAssist("bill")} className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-field font-semibold">
            <Icon name="receipt" className="h-[18px] w-[18px]" />
            {unpaid.length ? "Bill / pay" : "Request bill"}
          </button>
        </div>
      )}
      {d.assists.length > 0 && (
        <p className="px-5 pt-2 text-[13px] text-muted">
          {d.assists.some((a) => a.type === "waiter") ? "A team member has been called. " : ""}
          {d.assists.some((a) => a.type === "bill") ? "Your bill has been requested." : ""}
        </p>
      )}

      {d.loyalty && <div className="px-4">{<LoyaltyStrip l={d.loyalty} slug={venue.slug} />}</div>}

      <div className="px-5 pt-6">
        <Summary d={d} money={money} />
      </div>

      {notify !== "on" && cur < 2 && (
        <button onClick={enableNotify} className="mx-5 mt-4 flex items-center gap-2 text-[13.5px] font-semibold text-paprika">
          <Icon name="bell" className="h-4 w-4" />
          {notify === "denied" ? "Notifications are blocked. Keep this page open for live updates." : "Notify me when it's ready"}
        </button>
      )}

      {table && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] bg-gradient-to-t from-white via-white to-white/0 px-4 pt-4 pb-[max(18px,env(safe-area-inset-bottom))]">
          <a href={`/v/${venue.slug}/t/${table.token}`} className="flex h-[52px] items-center justify-center rounded-2xl bg-stone font-semibold">
            Order more
          </a>
        </div>
      )}

      {assist === "waiter" && table && <WaiterModal slug={venue.slug} token={table.token} onClose={() => { setAssist(null); refresh(); }} />}
      {assist === "bill" && table && (
        <BillSheet d={d} k={k} money={money} onClose={() => { setAssist(null); refresh(); }} />
      )}
    </div>
  );
}

function Summary({ d, money }: { d: Tracking; money: (v: number) => string }) {
  const { order, lines, venue } = d;
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="font-semibold">Order summary</span>
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${order.paymentStatus === "paid" ? "bg-[#E8F7EE] text-[#14532D]" : order.paymentStatus.includes("refund") ? "bg-[#E0F2FE] text-[#075985]" : "bg-stone text-ink-2"}`}>
          {order.paymentStatus === "paid" ? (order.paymentMethod === "card" ? "Paid by card" : "Paid") : order.paymentStatus === "unpaid" ? "Not paid yet" : order.paymentStatus === "refunded" ? "Refunded" : "Partly refunded"}
        </span>
      </div>
      <ul className="mt-2">
        {lines.map((l) => (
          <li key={l.id} className="flex justify-between gap-3 border-b border-line-2 py-2 text-[14px]">
            <span>
              {l.qty} × {l.name}
              {(l.modifiers.length > 0 || l.notes) && (
                <span className="block text-[12.5px] text-muted">{[...l.modifiers.map((m) => m.name), l.notes && `“${l.notes}”`].filter(Boolean).join(" · ")}</span>
              )}
            </span>
            <span className="num">{money(l.unitPrice * l.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="pt-2 text-[13.5px] text-ink-2">
        {order.service > 0 && (
          <div className="flex justify-between py-0.5">
            <span>Service charge</span>
            <span className="num">{money(order.service)}</span>
          </div>
        )}
        {!venue.pricesIncludeTax && (
          <div className="flex justify-between py-0.5">
            <span>{venue.taxName}</span>
            <span className="num">{money(order.tax)}</span>
          </div>
        )}
        {order.tip > 0 && (
          <div className="flex justify-between py-0.5">
            <span>Tip</span>
            <span className="num">{money(order.tip)}</span>
          </div>
        )}
        {order.refunded > 0 && (
          <div className="flex justify-between py-0.5 text-[#075985]">
            <span>Refunded</span>
            <span className="num">−{money(order.refunded)}</span>
          </div>
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-[17px] font-bold">
        <span>Total</span>
        <span className="num font-mono">{money(order.total)}</span>
      </div>
      {order.note && <p className="mt-2 text-[13px] text-muted">Note: “{order.note}”</p>}
    </div>
  );
}

function LoyaltyStrip({ l, slug, light }: { l: NonNullable<Tracking["loyalty"]>; slug: string; light?: boolean }) {
  return (
    <a href={`/v/${slug}/loyalty`} className={`mt-4 flex items-center gap-3 rounded-2xl p-3.5 ${light ? "bg-stone" : "bg-espresso text-white"}`}>
      <span className="flex flex-wrap gap-1">
        {Array.from({ length: l.target }).map((_, i) => (
          <span key={i} className={`h-3 w-3 rounded-full ${i < l.stamps ? "bg-paprika" : light ? "bg-field" : "bg-[#5A4A44]"}`} />
        ))}
      </span>
      <span className="text-[13.5px] font-medium">
        {l.stamps} of {l.target} · {l.target - l.stamps} more to {l.reward}
      </span>
    </a>
  );
}

function WaiterModal({ slug, token, onClose }: { slug: string; token: string; onClose: () => void }) {
  const [reason, setReason] = useState<string | null>(null);
  const [state, setState] = useState<"sending" | "sent" | "error">("sending");
  useEffect(() => {
    fetch("/api/assist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueSlug: slug, tableToken: token, type: "waiter" }) })
      .then((r) => setState(r.ok ? "sent" : "error"))
      .catch(() => setState("error"));
  }, [slug, token]);
  const pick = (r: string) => {
    setReason(r);
    fetch("/api/assist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueSlug: slug, tableToken: token, type: "waiter", reason: r }) });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button aria-label="Close" className="anim-fade absolute inset-0 bg-espresso/55" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="anim-pop relative w-full max-w-[420px] rounded-[22px] bg-white p-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-paprika-soft">
          {state === "sending" ? <Spinner className="h-7 w-7 text-paprika" /> : <Icon name="bell" className="h-[30px] w-[30px]" stroke="#D7263D" />}
        </div>
        <h2 className="mt-3 font-serif text-[26px]">{state === "error" ? "Couldn't reach the team" : "Someone is on the way"}</h2>
        <p className="mt-1.5 text-[14px] text-muted">{state === "error" ? "Please try again or wave to a member of staff." : "We've let the floor team know."}</p>
        <div className="mt-4 text-start text-[13px] font-semibold">What do you need? (optional)</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button key={r} onClick={() => pick(r)} aria-pressed={reason === r} className={`h-11 rounded-full border-[1.5px] px-3.5 text-[14px] ${reason === r ? "border-espresso bg-espresso text-white" : "border-field"}`}>
              {r}
            </button>
          ))}
        </div>
        <button onClick={onClose} className="mt-5 h-[50px] w-full rounded-2xl bg-paprika font-semibold text-white">
          Done
        </button>
      </div>
    </div>
  );
}

function BillSheet({ d, k, money, onClose }: { d: Tracking; k: string; money: (v: number) => string; onClose: () => void }) {
  const unpaid = d.tableOrders.filter((o) => o.paymentStatus === "unpaid");
  const left = unpaid.reduce((s, o) => s + o.total, 0);
  const [mode, setMode] = useState<"summary" | "card" | "done">("summary");
  const [card, setCard] = useState<CardState>(emptyCard);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const table = d.table!;

  useEffect(() => {
    fetch("/api/assist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueSlug: d.venue.slug, tableToken: table.token, type: "bill" }) });
  }, [d.venue.slug, table.token]);

  const pay = async () => {
    const v = validateCard(card);
    if (!v.ok) return setError({ field: v.field, message: v.message });
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1000));
    const res = await fetch(`/api/orders/${d.order.id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ k, action: "pay", orderIds: unpaid.map((o) => o.id), card: { last4: v.last4, brand: v.brand } }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      return setError({ field: j.field, message: j.error ?? "Payment failed" });
    }
    setMode("done");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label="Close" className="anim-fade absolute inset-0 bg-espresso/55" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="anim-sheet relative max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white px-5 pt-3.5 pb-[max(22px,env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-field" />
        {mode === "done" ? (
          <div className="py-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#E8F7EE]">
              <Icon name="check" className="h-8 w-8" stroke="#15803D" />
            </div>
            <h2 className="mt-3 font-serif text-[26px]">All paid, thank you!</h2>
            <p className="mt-1 text-muted">You're free to go whenever you like.</p>
            <button onClick={onClose} className="mt-5 h-[50px] w-full rounded-2xl bg-espresso font-semibold text-white">
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[22px]">Your bill</h2>
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[12px] font-semibold text-[#92400E]">Server notified</span>
            </div>
            <div className="mt-2.5">
              {d.tableOrders.map((o) => (
                <div key={o.id} className="flex justify-between py-1.5 text-[14px] text-ink-2">
                  <span>
                    Order #{o.code} {o.paymentStatus === "paid" ? "(paid)" : ""}
                  </span>
                  <span className="num">{money(o.total)}</span>
                </div>
              ))}
              <div className="mt-1.5 flex justify-between border-t border-dashed border-field pt-2 text-[16px] font-bold">
                <span>Left to pay</span>
                <span className="num font-mono">{money(left)}</span>
              </div>
            </div>
            {left === 0 ? (
              <p className="mt-4 rounded-xl bg-[#E8F7EE] px-3.5 py-3 text-[14px] text-[#14532D]">Everything is paid. Your server will be with you shortly.</p>
            ) : mode === "card" ? (
              <div className="mt-4">
                <CardForm value={card} onChange={setCard} error={error} />
                <button onClick={pay} disabled={busy} className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-paprika font-semibold text-white">
                  {busy ? (
                    <>
                      <Spinner /> Processing…
                    </>
                  ) : (
                    `Pay ${money(left)}`
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-4 flex gap-2.5">
                {d.venue.paymentMethods.includes("card") && (
                  <button onClick={() => setMode("card")} className="h-[50px] flex-1 rounded-2xl bg-paprika font-semibold text-white">
                    Pay {money(left)} now
                  </button>
                )}
                <button onClick={onClose} className="h-[50px] flex-1 rounded-2xl bg-stone font-semibold">
                  Pay at counter
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
