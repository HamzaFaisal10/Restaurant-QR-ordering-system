"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteItem, saveItem, type ItemInput } from "@/app/admin/actions";
import { formatMoney } from "@/lib/util";
import { FoodPhoto, Icon } from "../ui";
import { Btn, Card, Toggle, inputCls, labelCls, useAction } from "./kit";

const TAGS = ["Veg", "Vegan", "Spicy", "Gluten-free", "Halal", "18+"];
const ALLERGENS = ["Dairy", "Egg", "Gluten", "Nuts", "Peanuts", "Sesame", "Soy", "Fish", "Shellfish", "Mustard", "Celery", "Sulphites"];
const COLORS = ["#B7834E", "#9C5B34", "#6E3A28", "#A8602F", "#C9A27A", "#7A3B26", "#5A2C22", "#6F7B3C", "#C2603F", "#3E2620"];

export function ItemEditor({
  initial,
  categories,
  stations,
  currency,
  venueSlug,
}: {
  initial: ItemInput;
  categories: { id: string; name: string }[];
  stations: { id: string; name: string }[];
  currency: string;
  venueSlug: string;
}) {
  const router = useRouter();
  const dec = currency === "PKR" ? 0 : 2;
  const [it, setIt] = useState<ItemInput>(initial);
  const [priceStr, setPriceStr] = useState((initial.price / 100).toFixed(dec));
  const a = useAction();
  const [confirmDel, setConfirmDel] = useState(false);
  const set = <K extends keyof ItemInput>(k: K, v: ItemInput[K]) => setIt((x) => ({ ...x, [k]: v }));
  const toggleIn = (k: "tags" | "allergens", v: string) => set(k, it[k].includes(v) ? it[k].filter((x) => x !== v) : [...it[k], v]);
  const setGroup = (gi: number, patch: Partial<ItemInput["groups"][number]>) => set("groups", it.groups.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const setOpt = (gi: number, oi: number, patch: Partial<ItemInput["groups"][number]["options"][number]>) =>
    setGroup(gi, { options: it.groups[gi].options.map((o, i) => (i === oi ? { ...o, ...patch } : o)) });

  const minP = it.price + it.groups.reduce((s, g) => s + (g.required ? Math.min(...g.options.map((o) => o.priceDelta), 0) : 0), 0);
  const maxP =
    it.price +
    it.groups.reduce((s, g) => {
      const sorted = [...g.options.map((o) => o.priceDelta)].sort((x, y) => y - x);
      return s + sorted.slice(0, g.max).reduce((a, b) => a + Math.max(0, b), 0);
    }, 0);

  const save = () =>
    a.run(
      async () => {
        const price = Math.round(parseFloat(priceStr) * 100);
        const r = await saveItem({ ...it, price });
        if (r && "error" in r && r.error) return r;
        router.push(`/admin/menu?cat=${it.categoryId}`);
      }
    );

  return (
    <div className="mx-auto max-w-[1240px]">
      <div className="flex flex-wrap items-center gap-2.5">
        <Link href={`/admin/menu?cat=${it.categoryId}`} className="text-[14px] font-semibold text-paprika">
          Menu
        </Link>
        <span className="text-faint">/</span>
        <span className="text-[14px] text-ink-2">{categories.find((c) => c.id === it.categoryId)?.name}</span>
        <div className="ms-auto flex gap-2">
          <Link href={`/admin/menu?cat=${it.categoryId}`} className="inline-flex h-11 items-center rounded-xl border border-field bg-white px-4 text-[14px] font-semibold">
            Cancel
          </Link>
          <Btn kind="primary" pending={a.pending} onClick={save}>
            Save item
          </Btn>
        </div>
      </div>
      <h1 className="mt-2.5 font-serif text-[30px] md:text-[34px]">{it.name || "New item"}</h1>
      {a.error && <p className="mt-2 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-4 flex flex-wrap items-start gap-3.5">
        <Card className="flex-[1_1_360px] p-5">
          <div className="relative">
            <FoodPhoto src={it.photo} color={it.photoColor} alt={it.name || "Item photo"} className="h-[180px] w-full" rounded="rounded-[14px]" />
          </div>
          <label className={`${labelCls} mt-3.5`}>
            Photo URL
            <input value={it.photo ?? ""} onChange={(e) => set("photo", e.target.value || null)} placeholder="https://images.unsplash.com/…" className={`${inputCls} mt-1.5`} />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[12.5px] text-muted">No photo? Tile colour:</span>
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => set("photoColor", c)} className={`h-6 w-6 rounded-full ${it.photoColor === c ? "ring-2 ring-espresso ring-offset-2" : ""}`} style={{ background: c }} />
            ))}
          </div>
          <div className="mt-3.5 flex gap-3">
            <label className={`${labelCls} flex-[2]`}>
              Name (English)
              <input value={it.name} onChange={(e) => set("name", e.target.value)} className={`${inputCls} mt-1.5`} />
            </label>
            <label className={`${labelCls} flex-1`}>
              Price
              <input value={priceStr} onChange={(e) => setPriceStr(e.target.value)} inputMode="decimal" className={`${inputCls} mt-1.5 font-mono font-bold`} />
            </label>
          </div>
          <label className={`${labelCls} mt-3.5`}>
            Name (Urdu, optional)
            <input dir="rtl" value={it.nameUr ?? ""} onChange={(e) => set("nameUr", e.target.value || null)} className={`${inputCls} urdu mt-1.5`} />
          </label>
          <label className={`${labelCls} mt-3.5`}>
            Description
            <textarea value={it.description} onChange={(e) => set("description", e.target.value)} rows={2} className={`${inputCls} mt-1.5 h-auto py-2.5`} />
          </label>
          <label className={`${labelCls} mt-3.5`}>
            Description (Urdu, optional)
            <textarea dir="rtl" value={it.descriptionUr ?? ""} onChange={(e) => set("descriptionUr", e.target.value || null)} rows={2} className={`${inputCls} urdu mt-1.5 h-auto py-2`} />
          </label>
          <div className={`${labelCls} mt-3.5`}>Dietary tags</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {TAGS.map((t) => (
              <button key={t} type="button" aria-pressed={it.tags.includes(t)} onClick={() => toggleIn("tags", t)} className={`h-[34px] rounded-full border px-3 text-[13px] font-medium ${it.tags.includes(t) ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}>
                {t}
              </button>
            ))}
          </div>
          <div className={`${labelCls} mt-3.5`}>Allergens</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ALLERGENS.map((t) => (
              <button key={t} type="button" aria-pressed={it.allergens.includes(t)} onClick={() => toggleIn("allergens", t)} className={`h-[34px] rounded-full border px-3 text-[13px] font-medium ${it.allergens.includes(t) ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="mt-3.5 flex gap-3">
            <label className={`${labelCls} flex-1`}>
              Category
              <select value={it.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={`${inputCls} mt-1.5`}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={`${labelCls} flex-1`}>
              Send to station
              <select value={it.stationId ?? ""} onChange={(e) => set("stationId", e.target.value || null)} className={`${inputCls} mt-1.5`}>
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-stone px-3.5 py-3 text-[14px]">
            <span>{it.isAvailable ? "In stock" : "Sold out"}</span>
            <Toggle on={it.isAvailable} label="Available" onChange={(v) => set("isAvailable", v)} />
          </div>
        </Card>

        <Card className="flex-[1.3_1_420px] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold">Option groups</h2>
            <Btn
              onClick={() =>
                set("groups", [...it.groups, { name: "", nameUr: null, required: false, min: 0, max: 1, options: [{ name: "", nameUr: null, priceDelta: 0, isDefault: false, isAvailable: true }] }])
              }
            >
              + Add group
            </Btn>
          </div>
          {it.groups.length === 0 && <p className="mt-3 text-[14px] text-muted">Add groups for sides, sizes, extras or spice levels.</p>}
          {it.groups.map((g, gi) => (
            <div key={gi} className="mt-3 overflow-hidden rounded-[14px] border border-line">
              <div className="flex flex-wrap items-center gap-2.5 border-b border-line bg-[#FAFAF9] px-3.5 py-3">
                <input value={g.name} onChange={(e) => setGroup(gi, { name: e.target.value })} placeholder="Group name, e.g. Choose your side" aria-label="Group name" className={`${inputCls} h-10 min-w-[180px] flex-1 font-semibold`} />
                <label className="flex items-center gap-2 text-[13px] font-semibold">
                  <input type="checkbox" checked={g.required} onChange={(e) => setGroup(gi, { required: e.target.checked, min: e.target.checked ? Math.max(1, g.min) : 0 })} className="h-4 w-4 accent-[#D7263D]" />
                  Required
                </label>
                <label className="flex items-center gap-1 text-[13px]">
                  Min
                  <input type="number" min={0} value={g.min} onChange={(e) => setGroup(gi, { min: Number(e.target.value) })} className={`${inputCls} h-9 w-14 px-2`} />
                </label>
                <label className="flex items-center gap-1 text-[13px]">
                  Max
                  <input type="number" min={1} value={g.max} onChange={(e) => setGroup(gi, { max: Number(e.target.value) })} className={`${inputCls} h-9 w-14 px-2`} />
                </label>
                <button type="button" aria-label="Remove group" onClick={() => set("groups", it.groups.filter((_, i) => i !== gi))} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-white">
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </div>
              {g.options.map((o, oi) => (
                <div key={oi} className="flex flex-wrap items-center gap-2.5 border-b border-line-2 px-3.5 py-2 text-[14px]">
                  <input value={o.name} onChange={(e) => setOpt(gi, oi, { name: e.target.value })} placeholder="Option name" aria-label="Option name" className={`${inputCls} h-9 min-w-[140px] flex-1`} />
                  <input
                    defaultValue={(o.priceDelta / 100).toFixed(dec)}
                    onBlur={(e) => setOpt(gi, oi, { priceDelta: Math.round(parseFloat(e.target.value || "0") * 100) || 0 })}
                    aria-label="Price change"
                    className={`${inputCls} h-9 w-[84px] px-2 font-mono font-bold`}
                  />
                  <label className="flex items-center gap-1.5 text-[12.5px] text-ink-2">
                    <input type="checkbox" checked={o.isDefault} onChange={(e) => setOpt(gi, oi, { isDefault: e.target.checked })} className="h-4 w-4 accent-[#22C55E]" />
                    Default
                  </label>
                  <label className="flex items-center gap-1.5 text-[12.5px] text-ink-2">
                    <input type="checkbox" checked={!o.isAvailable} onChange={(e) => setOpt(gi, oi, { isAvailable: !e.target.checked })} className="h-4 w-4 accent-[#D7263D]" />
                    Sold out
                  </label>
                  <button type="button" aria-label="Remove option" onClick={() => setGroup(gi, { options: g.options.filter((_, i) => i !== oi) })} className="text-muted">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setGroup(gi, { options: [...g.options, { name: "", nameUr: null, priceDelta: 0, isDefault: false, isAvailable: true }] })}
                className="px-3.5 py-2.5 text-[13px] font-semibold text-paprika"
              >
                + Add option
              </button>
            </div>
          ))}
          <div className="mt-3.5 rounded-xl bg-stone px-3.5 py-3 text-[13px] text-ink-2">
            {it.groups.filter((g) => g.required).map((g) => `Guests must pick ${g.min === g.max ? g.min : `${g.min}–${g.max}`} from “${g.name || "this group"}”. `)}
            Price range on the menu: {formatMoney(Math.round(parseFloat(priceStr || "0") * 100) + (minP - it.price), currency)} – {formatMoney(Math.round(parseFloat(priceStr || "0") * 100) + (maxP - it.price), currency)}
          </div>
          {initial.id && (
            <div className="mt-6 border-t border-line pt-4">
              {!confirmDel ? (
                <button onClick={() => setConfirmDel(true)} className="text-[13.5px] font-semibold text-paprika-dark">
                  Delete this item
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
                  Delete “{it.name}” from the menu? This can&apos;t be undone.
                  <Btn kind="primary" pending={a.pending} onClick={() => a.run(() => deleteItem(initial.id!), () => router.push(`/admin/menu?cat=${it.categoryId}`))}>
                    Delete
                  </Btn>
                  <Btn onClick={() => setConfirmDel(false)}>Keep</Btn>
                </div>
              )}
            </div>
          )}
          <a href={`/v/${venueSlug}/pickup`} target="_blank" className="mt-4 inline-block text-[13px] font-semibold text-paprika">
            Preview the guest menu ↗
          </a>
        </Card>
      </div>
    </div>
  );
}
