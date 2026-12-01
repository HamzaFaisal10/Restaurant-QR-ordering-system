"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addCategory, renameCategory, reorder, setPrice, toggleCategory, toggleItem, deleteCategory } from "@/app/admin/actions";
import type { CategorySchedule } from "@/db/schema";
import { formatMoney, DAY_NAMES } from "@/lib/util";
import { FoodPhoto, Icon } from "../ui";
import { Btn, Card, Pill, Toggle, inputCls, labelCls, useAction } from "./kit";

type Cat = { id: string; name: string; nameUr: string | null; isAvailable: boolean; schedule: CategorySchedule; count: number };
type It = { id: string; categoryId: string; name: string; price: number; photo: string | null; photoColor: string; tags: string[]; isAvailable: boolean; groups: number; station: string | null };

function useDragList<T extends { id: string }>(initial: T[], onDrop: (ids: string[]) => void) {
  const [list, setList] = useState(initial);
  const [drag, setDrag] = useState<string | null>(null);
  // Sync from server props only when their content changes. `initial` is a new
  // array on every render, so depending on it directly loops forever.
  const sig = JSON.stringify(initial);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setList(initial), [sig]);
  const bind = (id: string) => ({
    draggable: true,
    onDragStart: () => setDrag(id),
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      if (!drag || drag === id) return;
      setList((l) => {
        const from = l.findIndex((x) => x.id === drag);
        const to = l.findIndex((x) => x.id === id);
        const next = [...l];
        const [m] = next.splice(from, 1);
        next.splice(to, 0, m);
        return next;
      });
    },
    onDragEnd: () => {
      setDrag(null);
      onDrop(list.map((x) => x.id));
    },
    "data-dragging": drag === id ? "1" : undefined,
  });
  const move = (id: string, dir: -1 | 1) => {
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
    onDrop(next.map((x) => x.id));
  };
  return { list, bind, move, drag };
}

export function MenuEditor({ cats, items, activeCat, currency }: { cats: Cat[]; items: It[]; activeCat: string; currency: string }) {
  const router = useRouter();
  const a = useAction();
  const catDrag = useDragList(cats, (ids) => a.run(() => reorder("categories", ids)));
  const visible = items.filter((i) => i.categoryId === activeCat);
  const itemDrag = useDragList(visible, (ids) => a.run(() => reorder("items", ids)));
  const cat = cats.find((c) => c.id === activeCat);
  const [newCat, setNewCat] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const dec = currency === "PKR" ? 0 : 2;

  return (
    <div className="mt-5 flex flex-wrap items-start gap-3.5">
      <Card className="flex-[1_1_270px] p-2.5">
        <div className="flex justify-between px-2 pt-1.5 pb-2.5 text-[12.5px] font-semibold tracking-wide text-muted">
          <span>CATEGORIES</span>
          <span>Shown</span>
        </div>
        {catDrag.list.map((c, i) => (
          <div
            key={c.id}
            {...catDrag.bind(c.id)}
            className={`group flex cursor-grab items-center gap-2 rounded-xl px-2.5 py-2.5 text-[14.5px] ${c.id === activeCat ? "bg-[#FDF4F5] font-semibold" : "hover:bg-[#FAFAF9]"} ${catDrag.drag === c.id ? "opacity-50" : ""}`}
          >
            <Icon name="drag" className="h-4 w-4 flex-none text-faint" />
            <Link href={`/admin/menu?cat=${c.id}`} className={`min-w-0 flex-1 ${!c.isAvailable ? "text-muted" : ""}`}>
              <span className="block truncate">
                {c.name} · {c.count}
              </span>
              {c.schedule && (
                <span className="block text-[12px] font-normal text-muted">
                  {c.schedule.days.map((d) => DAY_NAMES[d]).join(", ")} {c.schedule.start}–{c.schedule.end}
                </span>
              )}
            </Link>
            <span className="hidden gap-0.5 group-hover:flex">
              <button aria-label="Move up" disabled={i === 0} onClick={() => catDrag.move(c.id, -1)} className="h-7 w-6 text-faint hover:text-espresso disabled:opacity-30">
                ↑
              </button>
              <button aria-label="Move down" disabled={i === catDrag.list.length - 1} onClick={() => catDrag.move(c.id, 1)} className="h-7 w-6 text-faint hover:text-espresso disabled:opacity-30">
                ↓
              </button>
            </span>
            <Toggle on={c.isAvailable} label={`Show ${c.name}`} onChange={(v) => a.run(() => toggleCategory(c.id, v))} />
          </div>
        ))}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const name = newCat;
            a.setError(null);
            setAdding(true);
            try {
              const r = await addCategory(name);
              if (r && "error" in r && r.error) {
                a.setError(r.error);
                return;
              }
              setNewCat("");
              if (r && "id" in r && r.id) router.push(`/admin/menu?cat=${r.id}`);
              router.refresh();
            } catch (err) {
              a.setError((err as Error).message || "Something went wrong");
            } finally {
              setAdding(false);
            }
          }}
          className="m-2 flex gap-2"
        >
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" aria-label="New category name" className={inputCls} />
          <Btn kind="soft" disabled={!newCat.trim() || adding} pending={adding}>
            Add
          </Btn>
        </form>
      </Card>

      <Card className="flex-[3_1_520px] overflow-hidden">
        {cat ? (
          <>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3.5">
              <h2 className="font-serif text-[24px]">{cat.name}</h2>
              {!cat.isAvailable && <Pill tone="red">Hidden from guests</Pill>}
              <span className="text-[13px] text-muted">Drag to reorder · edit prices inline</span>
              <div className="ms-auto flex gap-2">
                <Btn onClick={() => setEditing((x) => !x)}>{editing ? "Close" : "Edit category"}</Btn>
                <Link href={`/admin/menu/item/new?cat=${cat.id}`} className="inline-flex h-11 items-center rounded-xl bg-paprika px-4 text-[14px] font-semibold text-white">
                  + Add item
                </Link>
              </div>
            </div>
            {editing && <CategoryForm cat={cat} onDone={() => setEditing(false)} />}
            {a.error && <p className="mx-4 mt-3 rounded-lg bg-paprika-soft px-3 py-2 text-[13px] text-paprika-dark">{a.error}</p>}
            {itemDrag.list.length === 0 && <p className="px-4 py-10 text-center text-muted">No items yet. Add the first one.</p>}
            {itemDrag.list.map((it) => (
              <div key={it.id} {...itemDrag.bind(it.id)} className={`flex cursor-grab flex-wrap items-center gap-3.5 border-b border-line-2 px-4 py-3 text-[14px] ${!it.isAvailable ? "bg-[#FAFAF9]" : ""} ${itemDrag.drag === it.id ? "opacity-50" : ""}`}>
                <Icon name="drag" className="h-4 w-4 flex-none text-faint" />
                <FoodPhoto src={it.photo} color={it.photoColor} alt={it.name} className={`h-[52px] w-[52px] flex-none ${!it.isAvailable ? "opacity-50" : ""}`} rounded="rounded-[10px]" />
                <div className="min-w-[160px] flex-1">
                  <Link href={`/admin/menu/item/${it.id}`} className={`font-semibold hover:underline ${!it.isAvailable ? "text-muted" : ""}`}>
                    {it.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {it.tags.map((t) => (
                      <Pill key={t} tone={t === "Spicy" ? "paprika" : "stone"}>
                        {t}
                      </Pill>
                    ))}
                    {it.groups > 0 && <Pill>{it.groups} option {it.groups === 1 ? "group" : "groups"}</Pill>}
                    {it.station && <Pill>{it.station}</Pill>}
                  </div>
                </div>
                <PriceInput id={it.id} price={it.price} dec={dec} />
                <span className={`w-[64px] text-[13px] ${it.isAvailable ? "text-muted" : "font-semibold text-[#B91C1C]"}`}>{it.isAvailable ? "In stock" : "Sold out"}</span>
                <Toggle on={it.isAvailable} label={`${it.name} available`} onChange={(v) => a.run(() => toggleItem(it.id, v))} />
                <Link href={`/admin/menu/item/${it.id}`} className="font-semibold text-paprika">
                  Edit
                </Link>
              </div>
            ))}
            {cat.count === 0 && (
              <div className="px-4 py-3">
                <button onClick={() => a.run(() => deleteCategory(cat.id), () => router.push("/admin/menu"))} className="text-[13px] font-semibold text-paprika-dark">
                  Delete this empty category
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="p-10 text-center text-muted">Create a category to start your menu.</p>
        )}
      </Card>
      <span className="sr-only" aria-live="polite">
        {a.pending ? "Saving" : "Saved"}
      </span>
      <span hidden>{formatMoney(0, currency)}</span>
    </div>
  );
}

function PriceInput({ id, price, dec }: { id: string; price: number; dec: number }) {
  const [v, setV] = useState((price / 100).toFixed(dec));
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  useEffect(() => setV((price / 100).toFixed(dec)), [price, dec]);
  const save = async () => {
    const n = Math.round(parseFloat(v) * 100);
    if (!Number.isFinite(n) || n === price) return;
    setState("saving");
    await setPrice(id, n);
    setState("saved");
    setTimeout(() => setState("idle"), 1200);
  };
  return (
    <label className="relative">
      <span className="sr-only">Price</span>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        inputMode="decimal"
        className={`h-[38px] w-[92px] rounded-[10px] border px-2.5 font-mono text-[14px] font-bold outline-none focus:border-espresso ${state === "saved" ? "border-ok" : "border-field"}`}
      />
      {state === "saved" && <span className="absolute -top-2 right-1 rounded bg-ok px-1 text-[10px] font-bold text-white">Saved</span>}
    </label>
  );
}

function CategoryForm({ cat, onDone }: { cat: Cat; onDone: () => void }) {
  const [name, setName] = useState(cat.name);
  const [nameUr, setNameUr] = useState(cat.nameUr ?? "");
  const [sched, setSched] = useState<boolean>(!!cat.schedule);
  const [days, setDays] = useState<number[]>(cat.schedule?.days ?? [0, 6]);
  const [start, setStart] = useState(cat.schedule?.start ?? "10:00");
  const [end, setEnd] = useState(cat.schedule?.end ?? "14:00");
  const a = useAction();
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line bg-[#FAFAF9] px-4 py-3.5">
      <label className={`${labelCls} min-w-[180px] flex-1`}>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} mt-1`} />
      </label>
      <label className={`${labelCls} min-w-[160px] flex-1`}>
        Urdu name (optional)
        <input dir="rtl" value={nameUr} onChange={(e) => setNameUr(e.target.value)} className={`${inputCls} urdu mt-1`} />
      </label>
      <label className="flex h-11 items-center gap-2 text-[13.5px] font-semibold">
        <input type="checkbox" checked={sched} onChange={(e) => setSched(e.target.checked)} className="h-4 w-4 accent-[#D7263D]" />
        Only at certain times
      </label>
      {sched && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex gap-1">
            {DAY_NAMES.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}
                className={`h-9 w-10 rounded-lg border text-[12px] font-semibold ${days.includes(i) ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}
              >
                {d}
              </button>
            ))}
          </div>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} aria-label="From" className={`${inputCls} w-[110px]`} />
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Until" className={`${inputCls} w-[110px]`} />
        </div>
      )}
      <Btn kind="dark" pending={a.pending} onClick={() => a.run(() => renameCategory(cat.id, name, nameUr || null, sched ? { days: days.sort(), start, end } : null), onDone)}>
        Save
      </Btn>
      {a.error && <p className="w-full text-[13px] text-paprika-dark">{a.error}</p>}
    </div>
  );
}
