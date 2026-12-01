"use client";
import { useState } from "react";
import { addArea, addTable, deleteTable, regenerateCodes, setArea } from "@/app/admin/actions";
import { Icon } from "../ui";
import { Btn, Card, Pill, Toggle, inputCls, useAction } from "./kit";

type A = { id: string; name: string; isOpen: boolean; closedMessage: string; tables: { id: string; label: string; seats: number; url: string; svg: string }[] };

export function Tables({ areas, origin }: { areas: A[]; origin: string }) {
  const a = useAction();
  const [newArea, setNewArea] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState(4);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const total = areas.reduce((s, x) => s + x.tables.length, 0);
  const copy = (url: string, id: string) => {
    navigator.clipboard?.writeText(url);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[34px]">Tables &amp; QR codes</h1>
          <div className="text-[14px] text-muted">
            {areas.length} areas · {total} tables · each QR opens the menu with its table locked in
          </div>
        </div>
        <div className="ms-auto flex flex-wrap gap-2">
          <a href="/api/table-cards" target="_blank" className="inline-flex h-11 items-center gap-2 rounded-xl bg-espresso px-4 text-[14px] font-semibold text-white">
            <Icon name="download" className="h-4 w-4" />
            Download all table cards (PDF)
          </a>
        </div>
      </div>
      {a.error && <p className="mt-3 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-5 flex flex-col gap-3.5">
        {areas.map((ar) => (
          <Card key={ar.id} className={`p-5 ${!ar.isOpen ? "bg-[#FAFAF9]" : ""}`}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[18px] font-semibold">{ar.name}</h2>
              <span className="text-[13px] text-muted">
                {ar.tables.length} tables · {ar.tables.reduce((s, x) => s + x.seats, 0)} seats
              </span>
              {!ar.isOpen && <Pill tone="red">Closed · message shown to guests</Pill>}
              <span className={`ms-auto text-[13px] font-semibold ${ar.isOpen ? "text-[#15803D]" : "text-muted"}`}>{ar.isOpen ? "Taking orders" : "Not taking orders"}</span>
              <Toggle on={ar.isOpen} label={`${ar.name} open`} onChange={(v) => a.run(() => setArea(ar.id, { isOpen: v }))} />
            </div>
            {!ar.isOpen && (
              <label className="mt-3 block text-[13px] font-semibold text-ink-2">
                Message guests see when they scan
                <input defaultValue={ar.closedMessage} onBlur={(e) => e.target.value !== ar.closedMessage && a.run(() => setArea(ar.id, { closedMessage: e.target.value }))} className={`${inputCls} mt-1.5`} />
              </label>
            )}
            <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2.5">
              {ar.tables.map((tb) => (
                <div key={tb.id} className="group relative flex flex-col items-center gap-1.5 rounded-xl border border-line bg-white p-2.5">
                  <div className="h-[84px] w-[84px]" dangerouslySetInnerHTML={{ __html: tb.svg }} role="img" aria-label={`QR code for table ${tb.label}`} />
                  <b className="font-mono">{tb.label}</b>
                  <span className="text-[12px] text-muted">{tb.seats} seats</span>
                  <div className="flex gap-1">
                    <a href={tb.url} target="_blank" title="Open as guest" className="grid h-8 w-8 place-items-center rounded-lg border border-field text-ink-2 hover:bg-stone">
                      <Icon name="eye" className="h-4 w-4" />
                    </a>
                    <button onClick={() => copy(tb.url, tb.id)} title="Copy link" className="grid h-8 w-8 place-items-center rounded-lg border border-field text-ink-2 hover:bg-stone">
                      {copied === tb.id ? <Icon name="check" className="h-4 w-4" /> : <Icon name="copy" className="h-4 w-4" />}
                    </button>
                    <a href={`/api/table-cards?table=${tb.id}`} target="_blank" title="Print card" className="grid h-8 w-8 place-items-center rounded-lg border border-field text-ink-2 hover:bg-stone">
                      <Icon name="print" className="h-4 w-4" />
                    </a>
                    <button onClick={() => setConfirm(tb.id)} title="Remove table" className="grid h-8 w-8 place-items-center rounded-lg border border-field text-ink-2 hover:bg-stone">
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </div>
                  {confirm === tb.id && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-white/95 p-2 text-center text-[12.5px]">
                      Remove {tb.label}? Its QR stops working.
                      <div className="flex gap-1.5">
                        <button onClick={() => a.run(() => deleteTable(tb.id), () => setConfirm(null))} className="rounded-lg bg-paprika px-2.5 py-1.5 font-semibold text-white">
                          Remove
                        </button>
                        <button onClick={() => setConfirm(null)} className="rounded-lg border border-field px-2.5 py-1.5 font-semibold">
                          Keep
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {adding === ar.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    a.run(() => addTable(ar.id, label, seats), () => {
                      setAdding(null);
                      setLabel("");
                    });
                  }}
                  className="flex flex-col gap-1.5 rounded-xl border border-espresso bg-white p-2.5"
                >
                  <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Table no." aria-label="Table number" className={`${inputCls} h-9`} />
                  <input type="number" min={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} aria-label="Seats" className={`${inputCls} h-9`} />
                  <Btn kind="dark" className="h-9" pending={a.pending}>
                    Add
                  </Btn>
                </form>
              ) : (
                <button onClick={() => setAdding(ar.id)} className="flex min-h-[170px] items-center justify-center rounded-xl border border-dashed border-field text-[13px] font-semibold text-ink-2 hover:bg-stone">
                  + Add table
                </button>
              )}
            </div>
            <div className="mt-3.5 flex flex-wrap items-center gap-3 text-[13.5px] text-ink-2">
              <a href={`/api/table-cards?area=${ar.id}`} target="_blank" className="font-semibold text-paprika">
                Download {ar.name} cards (PDF)
              </a>
              <button onClick={() => a.run(() => regenerateCodes(ar.id))} className="font-semibold text-paprika">
                Regenerate codes
              </button>
              <span className="text-muted">Old codes stop working right away</span>
            </div>
          </Card>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            a.run(() => addArea(newArea), () => setNewArea(""));
          }}
          className="flex max-w-[460px] gap-2"
        >
          <input value={newArea} onChange={(e) => setNewArea(e.target.value)} placeholder="New area, e.g. Garden" aria-label="New area name" className={inputCls} />
          <Btn kind="soft" disabled={!newArea.trim()}>
            + Add area
          </Btn>
        </form>
        <p className="text-[12.5px] text-muted">Table links use {origin}</p>
      </div>
    </>
  );
}
