"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Board, Ticket } from "@/lib/station";
import { fmtTime } from "@/lib/util";
import { Icon, mmss, useNow, usePoll } from "../ui";

const STATE_COLOR = { new: "#0EA5E9", preparing: "#F59E0B", ready: "#22C55E" } as const;

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const play = (f: number, at: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.28);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.3);
    };
    play(880, 0);
    play(1175, 0.18);
    setTimeout(() => ctx.close(), 800);
  } catch {}
}

export function KDS({ initial, staffName }: { initial: Board; staffName: string }) {
  const router = useRouter();
  const [stationId, setStationId] = useState(initial.station.id);
  const { data, refresh, setData } = usePoll<Board>(`/api/station/tickets?station=${stationId}`, 2000, initial);
  const b = data ?? initial;
  const now = useNow(1000, initial.serverTime);
  const [sound, setSound] = useState(true);
  const [autoPrint, setAutoPrint] = useState(initial.station.autoPrint);
  const [busyMenu, setBusyMenu] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const printFrame = useRef<HTMLIFrameElement>(null);

  // detect new tickets
  useEffect(() => {
    const ids = new Set(b.tickets.map((t) => t.orderId));
    if (seen.current === null) {
      seen.current = ids;
      return;
    }
    const added = [...ids].filter((id) => !seen.current!.has(id));
    seen.current = ids;
    if (added.length) {
      if (sound) beep();
      setFresh((f) => new Set([...f, ...added]));
      setTimeout(() => setFresh((f) => new Set([...f].filter((x) => !added.includes(x)))), 6000);
      if (autoPrint && printFrame.current) printFrame.current.src = `/station/ticket/${added[0]}?station=${b.station.id}&autoprint=1`;
    }
  }, [b.tickets, sound, autoPrint, b.station.id]);

  useEffect(() => {
    seen.current = null;
    setAutoPrint(b.station.autoPrint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stationId]);

  const bump = async (tk: Ticket, action: "start" | "ready" | "served" | "recall" | "back") => {
    // optimistic
    setData((prev) => {
      if (!prev) return prev;
      const tickets =
        action === "served"
          ? prev.tickets.filter((x) => x.orderId !== tk.orderId)
          : prev.tickets.map((x) =>
              x.orderId === tk.orderId ? { ...x, state: action === "start" || action === "back" ? "preparing" : action === "ready" ? "ready" : x.state } : x
            );
      return { ...prev, tickets: tickets as Ticket[] };
    });
    await fetch("/api/station/bump", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: tk.orderId, stationId: b.station.id, action }) });
    refresh();
  };

  const recall = async () => {
    if (!b.recall) return;
    await fetch("/api/station/bump", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: b.recall.orderId, stationId: b.station.id, action: "recall" }) });
    refresh();
  };

  const setBusy = async (on: boolean, etaMin = b.venue.busyEtaMin) => {
    setBusyMenu(false);
    await fetch("/api/station/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stationId: b.station.id, busy: { on, etaMin } }) });
    refresh();
  };
  const toggleAutoPrint = async () => {
    const v = !autoPrint;
    setAutoPrint(v);
    await fetch("/api/station/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stationId: b.station.id, autoPrint: v }) });
  };
  const logout = async () => {
    await fetch("/api/station/logout", { method: "POST" });
    router.push("/station");
  };

  const cols = useMemo(
    () => ({
      new: b.tickets.filter((t) => t.state === "new"),
      preparing: b.tickets.filter((t) => t.state === "preparing"),
      ready: b.tickets.filter((t) => t.state === "ready"),
    }),
    [b.tickets]
  );

  const clock = fmtTime(new Date(now), b.venue.timezone);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-espresso text-white">
      <header className="flex h-16 flex-none items-center gap-3.5 border-b border-espresso-3 px-6">
        <label className="relative">
          <span className="sr-only">Station</span>
          <select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            className="appearance-none rounded-lg bg-transparent pe-6 text-[22px] font-bold outline-none"
          >
            {b.stations.map((s) => (
              <option key={s.id} value={s.id} className="text-espresso">
                {s.name}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute end-0 top-1/2 -translate-y-1/2 text-[#C9C1BC]">▾</span>
        </label>
        <span className="hidden text-[14px] text-[#C9C1BC] md:inline">{b.venue.name}</span>
        <div className="relative ms-4">
          <button
            onClick={() => setBusyMenu((x) => !x)}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[14px] font-semibold ${b.venue.busyOn ? "bg-[#3B2A12] text-[#FCD34D]" : "bg-espresso-2 text-[#C9C1BC]"}`}
          >
            <span className={`h-2 w-2 rounded-full ${b.venue.busyOn ? "bg-amber" : "bg-[#5A4A44]"}`} />
            {b.venue.busyOn ? `Busy notice on · ${b.venue.busyEtaMin} min` : "Busy notice off"}
          </button>
          {busyMenu && (
            <div className="absolute top-11 left-0 z-20 w-64 rounded-2xl bg-white p-3 text-espresso shadow-xl">
              <div className="px-1 text-[13px] font-semibold text-muted">Guests see the wait and accept it before ordering</div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[15, 20, 25, 35, 45, 60].map((m) => (
                  <button key={m} onClick={() => setBusy(true, m)} className={`h-11 rounded-xl border font-mono text-[14px] font-bold ${b.venue.busyOn && b.venue.busyEtaMin === m ? "border-espresso bg-espresso text-white" : "border-field"}`}>
                    {m}m
                  </button>
                ))}
              </div>
              {b.venue.busyOn && (
                <button onClick={() => setBusy(false)} className="mt-2 h-11 w-full rounded-xl bg-stone font-semibold">
                  Turn off
                </button>
              )}
            </div>
          )}
        </div>
        <div className="ms-auto flex items-center gap-4 text-[14px] text-[#C9C1BC]">
          <button onClick={() => { setSound((s) => !s); if (!sound) beep(); }} className="flex items-center gap-2 hover:text-white" aria-pressed={sound}>
            <Icon name={sound ? "sound" : "mute"} className="h-[18px] w-[18px]" />
            <span className="hidden lg:inline">{sound ? "Sound on" : "Sound off"}</span>
          </button>
          <button onClick={toggleAutoPrint} className="flex items-center gap-2 hover:text-white" aria-pressed={autoPrint} title="Opens the print dialog for each new ticket. For silent printing, run Chrome in kiosk printing mode.">
            <Icon name="print" className="h-[18px] w-[18px]" />
            <span className="hidden lg:inline">Auto-print {autoPrint ? "on" : "off"}</span>
          </button>
          <a href="/station/floor" className="hidden items-center gap-2 hover:text-white md:flex">
            <Icon name="grid" className="h-[18px] w-[18px]" />
            Floor
          </a>
          <button onClick={logout} className="flex items-center gap-2 hover:text-white" title={`Signed in as ${staffName}`}>
            <Icon name="logout" className="h-[18px] w-[18px]" />
            <span className="hidden lg:inline">{staffName.split(" ")[0]} · Sign out</span>
          </button>
          <span className="font-mono text-[22px] font-bold text-white">{clock}</span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-4 px-6 py-4">
        {(["new", "preparing", "ready"] as const).map((col) => (
          <section key={col} className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2.5 text-[15px] font-bold tracking-wider text-[#E7E2DE]">
              <span className="h-3 w-3 rounded" style={{ background: STATE_COLOR[col] }} />
              {col.toUpperCase()}
              <span className="rounded-full bg-espresso-3 px-2.5 py-0.5 text-[13px]">{cols[col].length}</span>
            </div>
            <div className="no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-6">
              {cols[col].map((tk) => (
                <TicketCard key={tk.orderId} tk={tk} now={now} fresh={fresh.has(tk.orderId)} onBump={bump} stationId={b.station.id} timezone={b.venue.timezone} />
              ))}
              {cols[col].length === 0 && <div className="rounded-2xl border border-dashed border-[#4A3C38] p-6 text-center text-[14px] text-[#9A8E89]">{col === "new" ? "No new orders" : col === "preparing" ? "Nothing cooking" : "Nothing waiting"}</div>}
              {col === "ready" && b.recall && (
                <button onClick={recall} className="h-12 flex-none rounded-xl border-[1.5px] border-dashed border-[#5A4A44] text-[15px] font-semibold text-[#C9C1BC]">
                  Recall last bumped ({b.recall.code})
                </button>
              )}
            </div>
          </section>
        ))}
        <aside className="hidden w-[230px] flex-none flex-col rounded-2xl bg-espresso-2 px-[18px] py-4 xl:flex">
          <div className="text-[15px] font-bold tracking-wider text-[#E7E2DE]">ALL-DAY COUNTS</div>
          <div className="text-[13px] text-[#C9C1BC]">Still to cook, this station</div>
          <div className="no-scrollbar mt-2.5 flex-1 overflow-y-auto">
            {b.allDay.length === 0 && <p className="py-3 text-[14px] text-[#9A8E89]">All clear</p>}
            {b.allDay.map((a) => (
              <div key={a.name} className="flex justify-between gap-3 border-b border-espresso-3 py-2.5 text-[16px]">
                <span className="truncate">{a.name}</span>
                <b className="font-mono">{a.qty}</b>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[13px] text-[#C9C1BC]">Avg prep today</div>
          <div className="font-mono text-[26px] font-bold">{b.avgPrepSec ? mmss(b.avgPrepSec * 1000) : "–"}</div>
        </aside>
      </div>
      <iframe ref={printFrame} title="Ticket printer" className="hidden" />
    </div>
  );
}

function TicketCard({ tk, now, fresh, onBump, stationId, timezone }: { tk: Ticket; now: number; fresh: boolean; onBump: (t: Ticket, a: "start" | "ready" | "served" | "recall" | "back") => void; stationId: string; timezone: string }) {
  const age = now - new Date(tk.createdAt).getTime();
  const late = tk.state !== "ready" && age > 15 * 60000;
  const warn = tk.state !== "ready" && age > 8 * 60000;
  const strip = late ? "#EF4444" : STATE_COLOR[tk.state];
  const timerColor = late ? "#B91C1C" : warn ? "#B45309" : tk.state === "ready" ? "#15803D" : "#0369A1";
  return (
    <article className={`flex-none overflow-hidden rounded-[14px] bg-white text-espresso ${fresh ? "anim-new" : ""}`} style={{ borderTop: `8px solid ${strip}` }}>
      <div className="flex items-center gap-2 px-3.5 pt-3 pb-1.5">
        <span className="font-mono text-[22px] font-bold">{tk.type === "pickup" ? tk.code : tk.table ? (/^\d/.test(tk.table) ? `T${tk.table}` : tk.table) : tk.code}</span>
        <span className="truncate text-[14px] text-ink-2">
          {tk.type === "pickup" ? `Pickup ${tk.pickupAt ? fmtTime(tk.pickupAt, timezone) : ""}${tk.customerName ? ` · ${tk.customerName}` : ""}` : `${tk.area ?? ""} · #${tk.code}`}
        </span>
        <span className="ms-auto font-mono text-[20px] font-bold" style={{ color: timerColor }}>
          {mmss(age)}
        </span>
      </div>
      <ul>
        {tk.lines.map((l) => (
          <li key={l.id} className="px-3.5 py-0.5">
            <div className="text-[20px] leading-snug font-semibold">
              {l.qty} × {l.name}
            </div>
            {l.modifiers.length > 0 && <div className="ps-[30px] text-[15px] text-ink-2">{l.modifiers.join(" · ")}</div>}
            {l.notes && <div className="ps-[30px] text-[15px] font-semibold text-paprika-dark">Note: {l.notes}</div>}
          </li>
        ))}
      </ul>
      {tk.note && <div className="mx-3.5 mt-1.5 rounded-lg bg-[#FEF3C7] px-2.5 py-1.5 text-[14px] font-medium text-[#78350F]">Order note: {tk.note}</div>}
      {tk.otherStations.length > 0 && <div className="px-3.5 pt-1.5 text-[12.5px] text-muted">Also: {tk.otherStations.join(" · ")}</div>}
      <div className="flex gap-2 p-3.5 pt-2.5">
        {tk.state === "new" && (
          <button onClick={() => onBump(tk, "start")} className="h-12 flex-1 rounded-[10px] bg-sky text-[16px] font-bold text-[#062A3F]">
            Start preparing
          </button>
        )}
        {tk.state === "preparing" && (
          <button onClick={() => onBump(tk, "ready")} className="h-12 flex-1 rounded-[10px] bg-ok text-[16px] font-bold text-[#052E16]">
            Mark ready
          </button>
        )}
        {tk.state === "ready" && (
          <>
            <button onClick={() => onBump(tk, "back")} className="h-12 rounded-[10px] border border-field px-3 text-[14px] font-semibold text-ink-2">
              Undo
            </button>
            <button onClick={() => onBump(tk, "served")} className="h-12 flex-1 rounded-[10px] bg-espresso text-[16px] font-bold text-white">
              {tk.type === "pickup" ? "Collected" : "Served"}
            </button>
          </>
        )}
        <a href={`/station/ticket/${tk.orderId}?station=${stationId}`} target="_blank" aria-label="Print ticket" className="grid h-12 w-12 flex-none place-items-center rounded-[10px] border border-field text-ink-2">
          <Icon name="print" className="h-5 w-5" />
        </a>
      </div>
    </article>
  );
}
