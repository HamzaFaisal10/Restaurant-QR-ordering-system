"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Floor } from "@/lib/floor";
import { formatMoney, fmtTime } from "@/lib/util";
import { Icon, useNow, usePoll } from "../ui";

const ST = {
  empty: { bg: "#fff", border: "#DDD8D3", fg: "#6B625E", label: "Empty" },
  ordering: { bg: "#E0F2FE", border: "#0EA5E9", fg: "#075985", label: "Ordering" },
  waiting: { bg: "#FEF3C7", border: "#F59E0B", fg: "#92400E", label: "Waiting for food" },
  served: { bg: "#DCFCE7", border: "#22C55E", fg: "#166534", label: "Served" },
  bill: { bg: "#D7263D", border: "#D7263D", fg: "#fff", label: "Bill requested" },
} as const;

function ago(iso: string, now: number) {
  const m = Math.floor((now - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : `${m} min`;
}

export function FloorMap({ initial, staffName }: { initial: Floor; staffName: string }) {
  const router = useRouter();
  const { data, refresh } = usePoll<Floor>("/api/station/floor", 2500, initial);
  const f = data ?? initial;
  const now = useNow(15000, initial.serverTime);
  const [sel, setSel] = useState<string | null>(null);
  const money = (v: number) => formatMoney(v, f.venue.currency);
  const post = async (body: unknown) => {
    await fetch("/api/station/floor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    refresh();
  };
  const selected = f.tables.find((t) => t.id === sel);

  return (
    <div className="flex min-h-dvh flex-col bg-stone text-espresso">
      <header className="flex h-16 flex-none items-center gap-4 bg-espresso px-6 text-white">
        <span className="text-[22px] font-bold">Floor</span>
        <span className="text-[14px] text-[#C9C1BC]">
          {f.venue.name} · {f.seated} of {f.tables.length} tables active
        </span>
        <div className="ms-auto flex items-center gap-4 text-[14px] text-[#C9C1BC]">
          <a href="/station/kds" className="flex items-center gap-2 hover:text-white">
            <Icon name="flame" className="h-[18px] w-[18px]" />
            Kitchen
          </a>
          <button
            onClick={async () => {
              await fetch("/api/station/logout", { method: "POST" });
              router.push("/station");
            }}
            className="flex items-center gap-2 hover:text-white"
          >
            <Icon name="logout" className="h-[18px] w-[18px]" />
            {staffName.split(" ")[0]}
          </button>
          <span className="font-mono text-[22px] font-bold text-white">{fmtTime(new Date(now), f.venue.timezone)}</span>
        </div>
      </header>
      <div className="flex flex-1 flex-wrap gap-4 p-4 lg:flex-nowrap lg:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-4">
            {Object.entries(ST).map(([k, v]) => (
              <span key={k} className="flex items-center gap-1.5 text-[13px] text-ink-2">
                <span className="h-3.5 w-3.5 rounded" style={{ background: v.bg, border: `2px solid ${v.border}` }} />
                {v.label}
              </span>
            ))}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {f.areas.map((a, ai) => {
              const ts = f.tables.filter((t) => t.areaId === a.id);
              const h = Math.max(...ts.map((t) => t.y + t.h)) + 24;
              const w = Math.max(...ts.map((t) => t.x + t.w)) + 24;
              return (
                <div key={a.id} className={`relative overflow-x-auto rounded-[18px] border border-line bg-white ${ai === 0 ? "md:row-span-2" : ""} ${!a.isOpen ? "opacity-70" : ""}`}>
                  <div className="absolute top-3 left-4 flex items-center gap-2 text-[14px] font-bold tracking-wider text-ink-2">
                    {a.name.toUpperCase()}
                    {!a.isOpen && <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[11px] tracking-normal text-[#991B1B]">Closed</span>}
                  </div>
                  <div className="relative" style={{ height: h, minWidth: w }}>
                    {ts.map((t) => {
                      const late = t.waitMin != null && t.waitMin >= 15 && t.status !== "bill";
                      const s = ST[t.status];
                      return (
                        <button
                          key={t.id}
                          onClick={() => setSel(t.id)}
                          className={`absolute flex flex-col items-center justify-center border-2 font-mono text-[17px] font-bold transition ${t.shape === "round" ? "rounded-full" : "rounded-2xl"} ${sel === t.id ? "ring-4 ring-espresso/25" : ""}`}
                          style={{
                            left: t.x,
                            top: t.y,
                            width: t.w,
                            height: t.h,
                            background: late ? "#FEE2E2" : s.bg,
                            borderColor: late ? "#EF4444" : s.border,
                            color: late ? "#991B1B" : s.fg,
                          }}
                        >
                          {t.label}
                          <small className="font-sans text-[11px] font-semibold">
                            {t.status === "bill" ? "Bill" : t.waitMin != null && t.status === "waiting" ? `${t.waitMin} min` : t.status === "served" ? "Served" : t.status === "ordering" ? "New" : `${t.seats} seats`}
                          </small>
                          {t.ready.length > 0 && <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full border-2 border-white bg-ok" title="Food ready to run" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <aside className="flex w-full flex-none flex-col gap-2.5 lg:w-[310px]">
          {selected && (
            <div className="rounded-2xl border-2 border-espresso bg-white p-4">
              <div className="flex items-center justify-between">
                <b className="font-mono text-[20px]">{selected.label}</b>
                <button onClick={() => setSel(null)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg bg-stone">
                  <Icon name="close" className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1 text-[14px] text-ink-2">
                {ST[selected.status].label}
                {selected.waitMin != null ? ` · oldest order ${selected.waitMin} min` : ""}
              </div>
              {selected.ready.map((r) => (
                <button key={r.id} onClick={() => post({ action: "served", orderId: r.id })} className="mt-2.5 h-11 w-full rounded-xl bg-ok font-semibold text-[#052E16]">
                  Mark #{r.code} served
                </button>
              ))}
              {selected.unpaidTotal > 0 ? (
                <div className="mt-2.5">
                  <div className="text-[14px]">
                    Unpaid: <b>{money(selected.unpaidTotal)}</b>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => post({ action: "paid", orderIds: selected.unpaidIds, method: "cash" })} className="h-11 flex-1 rounded-xl bg-espresso font-semibold text-white">
                      Paid cash
                    </button>
                    <button onClick={() => post({ action: "paid", orderIds: selected.unpaidIds, method: "card" })} className="h-11 flex-1 rounded-xl border border-field font-semibold">
                      Paid card
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-[13px] text-muted">Nothing left to pay.</p>
              )}
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[16px] font-bold">Assistance</span>
            <span className="rounded-full bg-paprika px-2.5 py-0.5 text-[13px] font-bold text-white">{f.assists.length}</span>
          </div>
          {f.assists.length === 0 && <div className="rounded-2xl border border-line bg-white p-4 text-[14px] text-muted">No requests right now.</div>}
          {f.assists.map((a, i) => (
            <div key={a.id} className={`rounded-2xl border bg-white p-3.5 ${i === 0 && a.status === "open" ? "border-paprika shadow-[0_0_0_2px_#FDE7E9]" : "border-line"}`}>
              <div className="flex justify-between">
                <b className="font-mono text-[17px]">{a.table}</b>
                <span className="text-[12px] text-muted">{ago(a.createdAt, now)}</span>
              </div>
              <div className="mt-0.5 text-[15px]">
                {a.type === "bill" ? `Bill requested${a.amount ? ` · ${money(a.amount)} to pay` : " · all paid"}` : `Call waiter${a.reason ? ` · ${a.reason}` : ""}`}
              </div>
              <div className="mt-2.5 flex gap-2">
                {a.type === "waiter" ? (
                  a.status === "open" ? (
                    <button onClick={() => post({ action: "ack", assistId: a.id })} className="h-11 flex-1 rounded-[10px] bg-espresso font-semibold text-white">
                      On my way
                    </button>
                  ) : (
                    <button onClick={() => post({ action: "done", assistId: a.id })} className="h-11 flex-1 rounded-[10px] bg-ok font-semibold text-[#052E16]">
                      Done
                    </button>
                  )
                ) : (
                  <>
                    <button onClick={() => setSel(a.tableId)} className="h-11 flex-1 rounded-[10px] bg-paprika font-semibold text-white">
                      Take payment
                    </button>
                    <a href={`/station/bill/${a.tableId}`} target="_blank" className="grid h-11 flex-1 place-items-center rounded-[10px] border-[1.5px] border-field font-semibold">
                      Print bill
                    </a>
                  </>
                )}
              </div>
            </div>
          ))}
          {f.pickupUnpaid.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-3.5">
              <div className="text-[14px] font-semibold">Pickup · pay at counter</div>
              {f.pickupUnpaid.map((o) => (
                <div key={o.id} className="mt-2 flex items-center gap-2 text-[14px]">
                  <b className="font-mono">{o.code}</b>
                  <span className="flex-1 truncate">{o.name}</span>
                  <span>{money(o.total)}</span>
                  <button onClick={() => post({ action: "paid", orderIds: [o.id], method: "counter" })} className="h-9 rounded-lg bg-espresso px-3 text-[13px] font-semibold text-white">
                    Paid
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
