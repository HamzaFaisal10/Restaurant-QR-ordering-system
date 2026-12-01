"use client";
import { useState } from "react";
import { addSpecialDay, deleteSpecialDay, saveHours, setBusy, setOrdering } from "@/app/admin/actions";
import { DAY_NAMES } from "@/lib/util";
import { Btn, Card, Pill, inputCls, labelCls, useAction } from "./kit";

type H = { day: number; open: string; close: string; closed: boolean };

export function Hours({
  status,
  message,
  ack,
  busy,
  stations,
  hours,
  special,
  timezone,
  today,
}: {
  status: "open" | "paused" | "closed";
  message: string;
  ack: boolean;
  busy: { on: boolean; eta: number; stationId: string | null; since: string | null };
  stations: { id: string; name: string }[];
  hours: H[];
  special: { id: string; date: string; label: string }[];
  timezone: string;
  today: number;
}) {
  const a = useAction();
  const [msg, setMsg] = useState(message);
  const [needAck, setNeedAck] = useState(ack);
  const [eta, setEta] = useState(busy.eta);
  const [busySt, setBusySt] = useState<string>(busy.stationId ?? "");
  const [rows, setRows] = useState<H[]>(() => [1, 2, 3, 4, 5, 6, 0].map((d) => hours.find((h) => h.day === d) ?? { day: d, open: "12:00", close: "23:00", closed: true }));
  const [sdDate, setSdDate] = useState("");
  const [sdLabel, setSdLabel] = useState("");
  const [saved, setSaved] = useState(false);
  const seg = (k: "open" | "paused" | "closed", dot: string, label: string, sub: string) => (
    <button
      onClick={() => a.run(() => setOrdering(k, msg, needAck))}
      aria-pressed={status === k}
      className={`flex h-[72px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] border-[1.5px] text-[15px] font-semibold ${status === k ? (k === "open" ? "border-ok bg-[#F0FDF4] shadow-[0_0_0_3px_#DCFCE7]" : k === "paused" ? "border-amber bg-[#FFFBEB] shadow-[0_0_0_3px_#FEF3C7]" : "border-late bg-[#FEF2F2] shadow-[0_0_0_3px_#FEE2E2]") : "border-field bg-white"}`}
    >
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />
        {label}
      </span>
      <small className="text-[12px] font-normal text-muted">{sub}</small>
    </button>
  );
  return (
    <>
      <h1 className="font-serif text-[30px] md:text-[34px]">Hours &amp; ordering</h1>
      {a.error && <p className="mt-3 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-5 flex flex-wrap items-start gap-3.5">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3.5">
          <Card className="p-5">
            <div className="text-[16px] font-semibold">Ordering status</div>
            <div className="mt-3 flex gap-2.5">
              {seg("open", "#22C55E", "Open", "Guests can order")}
              {seg("paused", "#F59E0B", "Paused", "Menu view-only")}
              {seg("closed", "#EF4444", "Closed", "Shows closed message")}
            </div>
            <label className={`${labelCls} mt-3.5`}>
              Message when paused or closed
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} className={`${inputCls} mt-1.5 h-auto py-2.5`} />
            </label>
            <label className="mt-3 flex items-center gap-2.5 text-[14px]">
              <input type="checkbox" checked={needAck} onChange={(e) => setNeedAck(e.target.checked)} className="h-[18px] w-[18px] accent-[#D7263D]" />
              Guests must tap &quot;I understand&quot; (e.g. a weather notice)
            </label>
            <Btn className="mt-3" pending={a.pending} onClick={() => a.run(() => setOrdering(status, msg, needAck))}>
              Save message
            </Btn>
          </Card>
          <Card className={`p-5 ${busy.on ? "border-amber shadow-[0_0_0_3px_#FEF3C7]" : ""}`}>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[16px] font-semibold">Busy notice</span>
              {busy.on ? <Pill tone="amber">On{busy.since ? ` since ${new Date(busy.since).toLocaleTimeString("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit" })}` : ""}</Pill> : <Pill>Off</Pill>}
              <Btn kind={busy.on ? "ghost" : "dark"} className="ms-auto h-10" pending={a.pending} onClick={() => a.run(() => setBusy(!busy.on, eta, busySt || null))}>
                {busy.on ? "Turn off" : "Turn on"}
              </Btn>
            </div>
            <div className="mt-1.5 text-[13.5px] text-ink-2">Guests see the wait and tap Accept before they can add to cart.</div>
            <div className={`${labelCls} mt-3.5`}>Estimated wait</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[15, 20, 25, 35, 45].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setEta(m);
                    if (busy.on) a.run(() => setBusy(true, m, busySt || null));
                  }}
                  className={`h-[38px] rounded-full border px-3.5 font-mono text-[13px] font-semibold ${eta === m ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}
                >
                  {m} min
                </button>
              ))}
            </div>
            <label className={`${labelCls} mt-3.5`}>
              Applies to
              <select
                value={busySt}
                onChange={(e) => {
                  setBusySt(e.target.value);
                  if (busy.on) a.run(() => setBusy(true, eta, e.target.value || null));
                }}
                className={`${inputCls} mt-1.5`}
              >
                <option value="">Whole venue</option>
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} only
                  </option>
                ))}
              </select>
            </label>
          </Card>
        </div>
        <Card className="min-w-0 flex-[1_1_380px] p-5">
          <div className="flex items-center">
            <span className="text-[16px] font-semibold">Opening hours</span>
            <span className="ms-auto text-[13px] text-muted">{timezone}</span>
          </div>
          {rows.map((r, i) => (
            <div key={r.day} className="flex flex-wrap items-center gap-2.5 border-b border-line-2 py-2 text-[14px]">
              <b className="w-11">{DAY_NAMES[r.day]}</b>
              {r.closed ? (
                <span className="flex-1 text-muted">Closed</span>
              ) : (
                <>
                  <input type="time" aria-label={`${DAY_NAMES[r.day]} open`} value={r.open} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)))} className={`${inputCls} h-[38px] w-[110px] font-mono text-[13.5px]`} />
                  <span className="text-muted">to</span>
                  <input type="time" aria-label={`${DAY_NAMES[r.day]} close`} value={r.close} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)))} className={`${inputCls} h-[38px] w-[110px] font-mono text-[13.5px]`} />
                </>
              )}
              {r.day === today && <span className="text-[12px] font-semibold text-[#15803D]">Today</span>}
              <label className="ms-auto flex items-center gap-1.5 text-[12.5px] text-muted">
                <input type="checkbox" checked={r.closed} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)))} className="h-4 w-4" />
                Closed
              </label>
            </div>
          ))}
          <div className="mt-2 flex items-center gap-3">
            <Btn kind="dark" pending={a.pending} onClick={() => a.run(() => saveHours(rows), () => { setSaved(true); setTimeout(() => setSaved(false), 1500); })}>
              Save hours
            </Btn>
            <button onClick={() => setRows(rows.map((r) => ({ ...r, open: "00:00", close: "23:59", closed: false })))} className="text-[13px] font-semibold text-paprika">
              Open 24 hours
            </button>
            {saved && <span className="text-[13px] font-semibold text-[#15803D]">Saved</span>}
          </div>
          <div className="mt-5 text-[14px] font-semibold">Special days</div>
          {special.map((s) => (
            <div key={s.id} className="flex items-center gap-2 border-b border-line-2 py-2 text-[14px]">
              <span className="flex-1">
                {new Date(`${s.date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {s.label}
              </span>
              <Pill tone="red">Closed</Pill>
              <button onClick={() => a.run(() => deleteSpecialDay(s.id))} className="text-[13px] font-semibold text-muted hover:text-paprika">
                Remove
              </button>
            </div>
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            <input type="date" aria-label="Date" value={sdDate} onChange={(e) => setSdDate(e.target.value)} className={`${inputCls} w-[160px]`} />
            <input value={sdLabel} onChange={(e) => setSdLabel(e.target.value)} placeholder="Label, e.g. Eid" aria-label="Label" className={`${inputCls} min-w-[120px] flex-1`} />
            <Btn kind="soft" onClick={() => a.run(() => addSpecialDay(sdDate, sdLabel), () => { setSdDate(""); setSdLabel(""); })}>
              + Add
            </Btn>
          </div>
          <div className="mt-4 rounded-xl bg-stone px-3.5 py-2.5 text-[13px] text-ink-2">Outside these hours the menu stays visible but ordering is off. Pickup slots follow these hours.</div>
        </Card>
      </div>
    </>
  );
}
