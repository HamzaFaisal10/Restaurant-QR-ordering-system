"use client";
import { useState } from "react";
import { deleteSpecial, saveSpecial, type SpecialInput } from "@/app/admin/actions";
import { DAY_NAMES, formatMoney } from "@/lib/util";
import { FoodPhoto } from "../ui";
import { Btn, Card, Pill, Toggle, inputCls, labelCls, useAction } from "./kit";

type Sp = SpecialInput & { id: string; live: boolean; itemName: string; itemPrice: number; color: string; photo: string | null };

function daysLabel(d: number[]) {
  const s = [...d].sort().join();
  if (s === "0,1,2,3,4,5,6") return "Every day";
  if (s === "1,2,3,4,5") return "Mon–Fri";
  if (s === "0,6") return "Weekends";
  return [...d].sort().map((x) => DAY_NAMES[x]).join(", ");
}

export function Specials({ specials, items, currency, todayIdx }: { specials: Sp[]; items: { id: string; name: string; price: number }[]; currency: string; todayIdx: number }) {
  const [edit, setEdit] = useState<SpecialInput | null>(specials[0] ?? null);
  const a = useAction();
  const dec = currency === "PKR" ? 0 : 2;
  const blank = (): SpecialInput => ({ itemId: items[0]?.id ?? "", title: "", description: "", specialPrice: items[0]?.price ?? 0, days: [1, 2, 3, 4, 5], startTime: "12:00", endTime: "15:00", popup: true, dailyLimit: null, isActive: true });
  const money = (v: number) => formatMoney(v, currency);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[34px]">Specials</h1>
          <div className="text-[14px] text-muted">Shown as a pop-up when guests open the menu, and pinned at the top</div>
        </div>
        <Btn kind="primary" className="ms-auto" onClick={() => setEdit(blank())}>
          + New special
        </Btn>
      </div>
      <div className="mt-5 flex flex-wrap items-start gap-3.5">
        <Card className="flex-[2_1_520px] px-5 py-2">
          {specials.length === 0 && <p className="py-8 text-center text-muted">No specials yet.</p>}
          {specials.map((s) => (
            <button key={s.id} onClick={() => setEdit(s)} className={`flex w-full flex-wrap items-center gap-3.5 border-b border-line-2 py-3.5 text-start last:border-0 ${edit && "id" in edit && edit.id === s.id ? "opacity-100" : ""}`}>
              <FoodPhoto src={s.photo} color={s.color} alt={s.title} className="h-16 w-16 flex-none" />
              <div className="min-w-[180px] flex-1">
                <div className="text-[15px] font-semibold">{s.title}</div>
                <div className="mt-0.5 text-[13px] text-muted">
                  {daysLabel(s.days)} · {s.startTime}–{s.endTime} · {money(s.specialPrice)}
                  {s.specialPrice < s.itemPrice ? ` (was ${money(s.itemPrice)})` : ""}
                  {s.dailyLimit ? ` · ${s.dailyLimit} a day` : ""}
                </div>
              </div>
              {!s.isActive ? <Pill>Off</Pill> : s.live ? <Pill tone="green">Live now</Pill> : <Pill tone="sky">Scheduled</Pill>}
              <Pill tone={s.popup ? "paprika" : "stone"}>{s.popup ? "Pop-up" : "Row only"}</Pill>
            </button>
          ))}
          <div className="mt-3 mb-3 font-semibold">This week</div>
          <div className="grid grid-cols-[70px_repeat(7,minmax(0,1fr))] gap-1 text-[12px] font-semibold text-muted">
            <span />
            {DAY_NAMES.map((d, i) => (
              <span key={d} className={i === todayIdx ? "text-paprika" : ""}>
                {d}
              </span>
            ))}
          </div>
          {specials.filter((s) => s.isActive).map((s) => (
            <div key={s.id} className="mt-1 grid grid-cols-[70px_repeat(7,minmax(0,1fr))] gap-1 text-[12px]">
              <span className="truncate text-muted" title={s.title}>
                {s.startTime}
              </span>
              {DAY_NAMES.map((_, i) => (
                <span key={i} title={s.days.includes(i) ? s.title : ""} className={`h-[26px] rounded-md ${i === todayIdx && s.days.includes(i) ? "ring-2 ring-paprika" : ""}`} style={{ background: s.days.includes(i) ? s.color : "transparent" }} />
              ))}
            </div>
          ))}
          <div className="h-4" />
        </Card>
        {edit && (
          <Card className="flex-[1_1_320px] p-5">
            <div className="text-[16px] font-semibold">{"id" in edit && edit.id ? `Edit: ${edit.title}` : "New special"}</div>
            <label className={`${labelCls} mt-3.5`}>
              Menu item
              <select
                value={edit.itemId}
                onChange={(e) => {
                  const it = items.find((x) => x.id === e.target.value);
                  setEdit({ ...edit, itemId: e.target.value, title: edit.title || it?.name || "", specialPrice: it?.price ?? edit.specialPrice });
                }}
                className={`${inputCls} mt-1.5`}
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({money(i.price)})
                  </option>
                ))}
              </select>
            </label>
            <label className={`${labelCls} mt-3.5`}>
              Title
              <input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} className={`${inputCls} mt-1.5`} />
            </label>
            <label className={`${labelCls} mt-3.5`}>
              Description
              <textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} rows={2} className={`${inputCls} mt-1.5 h-auto py-2.5`} />
            </label>
            <div className="mt-3.5 flex gap-2.5">
              <label className={`${labelCls} flex-1`}>
                Special price
                <input
                  key={edit.itemId + ("id" in edit ? edit.id : "")}
                  defaultValue={(edit.specialPrice / 100).toFixed(dec)}
                  onBlur={(e) => setEdit({ ...edit, specialPrice: Math.round(parseFloat(e.target.value || "0") * 100) })}
                  className={`${inputCls} mt-1.5 font-mono font-bold`}
                />
              </label>
              <label className={`${labelCls} flex-1`}>
                Daily limit
                <input
                  value={edit.dailyLimit ?? ""}
                  placeholder="No limit"
                  onChange={(e) => setEdit({ ...edit, dailyLimit: e.target.value ? Math.max(1, parseInt(e.target.value) || 1) : null })}
                  inputMode="numeric"
                  className={`${inputCls} mt-1.5`}
                />
              </label>
            </div>
            <div className={`${labelCls} mt-3.5`}>Days</div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {DAY_NAMES.map((d, i) => (
                <button
                  key={d}
                  onClick={() => setEdit({ ...edit, days: edit.days.includes(i) ? edit.days.filter((x) => x !== i) : [...edit.days, i] })}
                  aria-pressed={edit.days.includes(i)}
                  className={`h-9 w-[42px] rounded-[9px] border text-[12.5px] font-semibold ${edit.days.includes(i) ? "border-espresso bg-espresso text-white" : "border-field bg-white text-ink-2"}`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="mt-3.5 flex gap-2.5">
              <label className={`${labelCls} flex-1`}>
                From
                <input type="time" value={edit.startTime} onChange={(e) => setEdit({ ...edit, startTime: e.target.value })} className={`${inputCls} mt-1.5`} />
              </label>
              <label className={`${labelCls} flex-1`}>
                Until
                <input type="time" value={edit.endTime} onChange={(e) => setEdit({ ...edit, endTime: e.target.value })} className={`${inputCls} mt-1.5`} />
              </label>
            </div>
            <div className="mt-4 flex items-center justify-between text-[14px]">
              <span>Show as a pop-up when the menu opens</span>
              <Toggle on={edit.popup} label="Pop-up" onChange={(v) => setEdit({ ...edit, popup: v })} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[14px]">
              <span>Special is switched on</span>
              <Toggle on={edit.isActive} label="Active" onChange={(v) => setEdit({ ...edit, isActive: v })} />
            </div>
            {a.error && <p className="mt-3 text-[13px] text-paprika-dark">{a.error}</p>}
            <Btn kind="dark" className="mt-4 w-full" pending={a.pending} onClick={() => a.run(() => saveSpecial(edit), () => !("id" in edit && edit.id) && setEdit(null))}>
              Save special
            </Btn>
            {"id" in edit && edit.id && (
              <button onClick={() => a.run(() => deleteSpecial(edit.id!), () => setEdit(null))} className="mt-3 w-full text-[13px] font-semibold text-paprika-dark">
                Delete special
              </button>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
