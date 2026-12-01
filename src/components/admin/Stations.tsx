"use client";
import { useMemo, useState } from "react";
import { routeItems, saveStation } from "@/app/admin/actions";
import { Btn, Card, Pill, Toggle, inputCls, labelCls, useAction } from "./kit";

type St = { id: string; name: string; kind: string; printerName: string; autoPrint: boolean; online: boolean; items: number };
type It = { id: string; name: string; category: string; stationId: string | null };

export function Stations({ stations, items, categories }: { stations: St[]; items: It[]; categories: string[] }) {
  const a = useAction();
  const [edit, setEdit] = useState<Partial<St> | null>(null);
  const [cat, setCat] = useState("all");
  const list = useMemo(() => items.filter((i) => cat === "all" || i.category === cat), [items, cat]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[34px]">Stations &amp; routing</h1>
          <div className="text-[14px] text-muted">Each item goes to one station&apos;s screen and printer</div>
        </div>
        <Btn kind="primary" className="ms-auto" onClick={() => setEdit({ name: "", kind: "kitchen", printerName: "", autoPrint: false })}>
          + Add station
        </Btn>
      </div>
      {a.error && <p className="mt-3 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {stations.map((s) => (
          <button key={s.id} onClick={() => setEdit(s)} className="min-w-[240px] flex-1 rounded-[14px] border border-line bg-white p-4 text-start hover:border-espresso">
            <div className="flex items-center gap-2">
              <b className="text-[16px]">{s.name}</b>
              <span className="ms-auto">{s.online ? <Pill tone="green">Screen online</Pill> : <Pill>Screen offline</Pill>}</span>
            </div>
            <div className="mt-1.5 flex justify-between py-1 text-[13.5px] text-ink-2">
              <span>Items</span>
              <b>{s.items}</b>
            </div>
            <div className="flex justify-between py-1 text-[13.5px] text-ink-2">
              <span>Printer</span>
              <span>{s.printerName || "None · screen only"}</span>
            </div>
            <div className="flex justify-between py-1 text-[13.5px] text-ink-2">
              <span>Auto-print</span>
              <span>{s.autoPrint ? "On" : "Off"}</span>
            </div>
          </button>
        ))}
      </div>
      {edit && (
        <Card className="mt-3.5 flex flex-wrap items-end gap-3 p-4">
          <label className={`${labelCls} min-w-[180px] flex-1`}>
            Station name
            <input value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={`${inputCls} mt-1.5`} />
          </label>
          <label className={`${labelCls} w-[150px]`}>
            Type
            <select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })} className={`${inputCls} mt-1.5`}>
              <option value="kitchen">Kitchen</option>
              <option value="bar">Bar</option>
              <option value="dessert">Desserts</option>
            </select>
          </label>
          <label className={`${labelCls} min-w-[160px] flex-1`}>
            Printer name (optional)
            <input value={edit.printerName ?? ""} onChange={(e) => setEdit({ ...edit, printerName: e.target.value })} placeholder="e.g. Kitchen 80mm" className={`${inputCls} mt-1.5`} />
          </label>
          <label className="flex h-11 items-center gap-2 text-[13.5px] font-semibold">
            <Toggle on={!!edit.autoPrint} label="Auto-print" onChange={(v) => setEdit({ ...edit, autoPrint: v })} />
            Auto-print new tickets
          </label>
          <Btn kind="dark" pending={a.pending} onClick={() => a.run(() => saveStation({ id: edit.id, name: edit.name ?? "", kind: edit.kind ?? "kitchen", printerName: edit.printerName ?? "", autoPrint: !!edit.autoPrint }), () => setEdit(null))}>
            Save
          </Btn>
          <Btn onClick={() => setEdit(null)}>Cancel</Btn>
        </Card>
      )}
      <Card className="mt-3.5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3.5">
          <b className="text-[16px]">Item routing</b>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category" className={`${inputCls} h-10 w-auto`}>
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {cat !== "all" && (
            <span className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
              Send all {cat} to:
              {stations.map((s) => (
                <button key={s.id} onClick={() => a.run(() => routeItems(list.map((i) => i.id), s.id))} className="rounded-lg border border-field bg-white px-2.5 py-1.5 font-semibold text-espresso">
                  {s.name}
                </button>
              ))}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[12px] text-muted">
                <th className="border-b border-line px-4 py-2.5">Item</th>
                <th className="border-b border-line px-4 py-2.5">Category</th>
                {stations.map((s) => (
                  <th key={s.id} className="border-b border-line px-4 py-2.5 text-center whitespace-nowrap">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td className="border-b border-line-2 px-4 py-2">{i.name}</td>
                  <td className="border-b border-line-2 px-4 py-2 text-muted">{i.category}</td>
                  {stations.map((s) => (
                    <td key={s.id} className="border-b border-line-2 px-4 py-2 text-center">
                      <input type="radio" name={`r-${i.id}`} aria-label={`Send ${i.name} to ${s.name}`} checked={i.stationId === s.id} onChange={() => a.run(() => routeItems([i.id], s.id))} className="h-5 w-5 accent-[#D7263D]" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line bg-[#FAFAF9] px-4 py-3 text-[13px] text-ink-2">
          Tickets print from the station tablet&apos;s browser on any 80mm receipt printer. Chrome asks to confirm each print; for silent printing, start Chrome with kiosk printing turned on. Direct Wi-Fi printer and POS connections (Square, Clover, Toast) can be added for venues that need them.
        </div>
      </Card>
    </>
  );
}
