"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { CartLine, GuestItem, GuestPayload } from "@/lib/guest-types";
import { computeTotals, bpToPct } from "@/lib/pricing";
import { formatMoney } from "@/lib/util";
import { FoodPhoto, Icon, Spinner } from "../ui";
import { DICTS, LangCtx, trTerm, type Lang } from "./i18n";
import { ItemSheet, type SheetResult } from "./ItemSheet";
import { CardForm, emptyCard, validateCard, type CardState } from "./CardForm";

type View = "menu" | "cart" | "checkout";

function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setV(JSON.parse(raw));
    } catch {}
    loaded.current = true;
  }, [key]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }, [key, v]);
  return [v, setV] as const;
}

function sessionFlag(key: string) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function setSessionFlag(key: string) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {}
}

export function GuestApp({ payload }: { payload: GuestPayload }) {
  const { venue, categories, items, specials, status, context } = payload;
  const router = useRouter();
  const mode = context.mode;
  const cartKey = `tt-cart:${venue.slug}:${mode === "table" ? context.tableToken : "pickup"}`;
  const [cart, setCart] = useStored<CartLine[]>(cartKey, []);
  const [lang, setLang] = useStored<Lang>(`tt-lang:${venue.slug}`, venue.languages.includes("ur") && venue.region === "pk" ? "en" : "en");
  const t = DICTS[lang];
  const L = useCallback((en: string, ur: string | null) => (lang === "ur" && ur ? ur : en), [lang]);
  const money = (v: number) => formatMoney(v, venue.currency);

  const [view, setView] = useState<View>("menu");
  const [sheet, setSheet] = useState<{ item: GuestItem; editKey?: string } | null>(null);
  const [showSpecials, setShowSpecials] = useState(false);
  const [busyFor, setBusyFor] = useState<GuestItem | null>(null);
  const [ackOpen, setAckOpen] = useState(false);
  const [query, setQuery] = useState("");

  const areaClosed = mode === "table" && !context.areaOpen;
  const canOrder = status.ordering === "open" && status.openNow && !areaClosed;
  const busyKey = `tt-busy-ok:${venue.slug}:${status.busy.etaMin}`;

  useEffect(() => {
    const popupSpecials = specials.filter((s) => s.popup);
    if (popupSpecials.length && canOrder && !sessionFlag(`tt-specials:${venue.slug}`)) {
      const id = setTimeout(() => setShowSpecials(true), 450);
      return () => clearTimeout(id);
    }
    if (status.ordering !== "open" && status.requiresAck && !sessionFlag(`tt-ack:${venue.slug}`)) setAckOpen(true);
  }, [specials, canOrder, status, venue.slug]);

  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);

  const openItem = (item: GuestItem) => {
    if (canOrder && status.busy.on && !sessionFlag(busyKey)) {
      setBusyFor(item);
      return;
    }
    setSheet({ item });
  };

  const quickAdd = (item: GuestItem) => {
    if (item.groups.length) return openItem(item);
    if (canOrder && status.busy.on && !sessionFlag(busyKey)) return setBusyFor(item);
    addLine(item, { qty: 1, modifierIds: [], modifierNames: [], unitPrice: item.price, notes: "" });
  };

  const addLine = (item: GuestItem, r: SheetResult, editKey?: string) => {
    setCart((prev) => {
      const key = `${item.id}|${[...r.modifierIds].sort().join(",")}|${r.notes}`;
      let next = editKey ? prev.filter((l) => l.key !== editKey) : [...prev];
      const existing = next.find((l) => l.key === key);
      if (existing) next = next.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + r.qty) } : l));
      else
        next.push({
          key,
          itemId: item.id,
          name: item.name,
          nameUr: item.nameUr,
          qty: r.qty,
          unitPrice: r.unitPrice,
          modifierIds: r.modifierIds,
          modifierNames: r.modifierNames,
          notes: r.notes,
        });
      return next;
    });
    setSheet(null);
    toast(`${L(item.name, item.nameUr)} · ${lang === "ur" ? "شامل ہو گیا" : "added"}`);
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = (m: string) => {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 1800);
  };

  // Drop cart lines whose item vanished or sold out.
  useEffect(() => {
    setCart((prev) => prev.filter((l) => itemById.get(l.itemId)?.available));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemById]);

  const dir = lang === "ur" ? "rtl" : "ltr";

  return (
    <LangCtx.Provider value={{ lang, t }}>
      <div dir={dir} lang={lang} className={`mx-auto min-h-dvh max-w-[480px] bg-white ${lang === "ur" ? "urdu-ui" : ""}`}>
        {view === "menu" && (
          <MenuView
            payload={payload}
            L={L}
            money={money}
            query={query}
            setQuery={setQuery}
            canOrder={canOrder}
            areaClosed={areaClosed}
            onOpen={openItem}
            onQuickAdd={quickAdd}
            onSpecials={() => setShowSpecials(true)}
            lang={lang}
            setLang={setLang}
          />
        )}
        {view === "cart" && (
          <CartView
            payload={payload}
            cart={cart}
            setCart={setCart}
            L={L}
            money={money}
            onBack={() => setView("menu")}
            onEdit={(line) => {
              const it = itemById.get(line.itemId);
              if (it) setSheet({ item: it, editKey: line.key });
            }}
            onContinue={() => setView("checkout")}
          />
        )}
        {view === "checkout" && (
          <CheckoutView
            payload={payload}
            cart={cart}
            money={money}
            onBack={() => setView("cart")}
            onPlaced={(id, k) => {
              setCart([]);
              router.push(`/o/${id}?k=${k}`);
            }}
          />
        )}

        {view === "menu" && count > 0 && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] px-3.5 pb-[max(14px,env(safe-area-inset-bottom))]">
            <button
              onClick={() => setView("cart")}
              className="pointer-events-auto flex h-14 w-full items-center rounded-2xl bg-paprika px-4 text-white shadow-[0_8px_24px_rgba(215,38,61,.35)]"
            >
              <span className="num grid h-7 min-w-7 place-items-center rounded-full bg-white px-1.5 text-[13px] font-bold text-paprika">{count}</span>
              <span className="mx-2.5 font-semibold">{t.viewCart}</span>
              <span className="num ms-auto font-mono font-bold">{money(subtotal)}</span>
            </button>
          </div>
        )}

        {toastMsg && view === "menu" && (
          <div className="anim-pop fixed inset-x-0 bottom-24 z-40 mx-auto w-fit rounded-full bg-espresso px-4 py-2 text-[13.5px] font-medium text-white shadow-lg">{toastMsg}</div>
        )}

        {sheet && (
          <ItemSheet
            key={sheet.item.id + (sheet.editKey ?? "")}
            item={sheet.item}
            currency={venue.currency}
            canOrder={canOrder}
            initial={(() => {
              const l = sheet.editKey ? cart.find((x) => x.key === sheet.editKey) : undefined;
              return l ? { qty: l.qty, modifierIds: l.modifierIds, notes: l.notes } : undefined;
            })()}
            onClose={() => setSheet(null)}
            onAdd={(r) => addLine(sheet.item, r, sheet.editKey)}
          />
        )}

        {showSpecials && (
          <SpecialsPopup
            payload={payload}
            money={money}
            onClose={() => {
              setShowSpecials(false);
              setSessionFlag(`tt-specials:${venue.slug}`);
            }}
            onAdd={(itemId) => {
              setShowSpecials(false);
              setSessionFlag(`tt-specials:${venue.slug}`);
              const it = itemById.get(itemId);
              if (it) openItem(it);
            }}
          />
        )}

        {busyFor && (
          <BusySheet
            eta={status.busy.etaMin}
            station={status.busy.stationName}
            onAccept={() => {
              setSessionFlag(busyKey);
              const it = busyFor;
              setBusyFor(null);
              if (it.groups.length) setSheet({ item: it });
              else addLine(it, { qty: 1, modifierIds: [], modifierNames: [], unitPrice: it.price, notes: "" });
            }}
            onClose={() => setBusyFor(null)}
          />
        )}

        {ackOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
            <div className="anim-fade absolute inset-0 bg-espresso/60" />
            <div role="dialog" aria-modal="true" className="anim-sheet relative w-full max-w-[480px] rounded-t-3xl bg-white p-6 sm:rounded-3xl">
              <div className="text-[12px] font-bold tracking-wider text-paprika-dark">{status.ordering === "paused" ? t.orderingPaused.toUpperCase() : t.orderingClosed.toUpperCase()}</div>
              <p className="mt-2 text-[16px] leading-relaxed">{status.message}</p>
              <button
                onClick={() => {
                  setAckOpen(false);
                  setSessionFlag(`tt-ack:${venue.slug}`);
                }}
                className="mt-5 h-[52px] w-full rounded-2xl bg-espresso font-semibold text-white"
              >
                {t.understand}
              </button>
            </div>
          </div>
        )}
        {/* keep categories referenced for type narrowing */}
        <span hidden>{categories.length}</span>
      </div>
    </LangCtx.Provider>
  );
}

/* ---------------------------------- Menu ---------------------------------- */

function MenuView({
  payload,
  L,
  money,
  query,
  setQuery,
  canOrder,
  areaClosed,
  onOpen,
  onQuickAdd,
  onSpecials,
  lang,
  setLang,
}: {
  payload: GuestPayload;
  L: (en: string, ur: string | null) => string;
  money: (v: number) => string;
  query: string;
  setQuery: (s: string) => void;
  canOrder: boolean;
  areaClosed: boolean;
  onOpen: (i: GuestItem) => void;
  onQuickAdd: (i: GuestItem) => void;
  onSpecials: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
}) {
  const { venue, categories, items, specials, status, context } = payload;
  const t = DICTS[lang];
  const [active, setActive] = useState<string>(specials.length ? "specials" : categories[0]?.id);
  const tabsRef = useRef<HTMLDivElement>(null);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? items.filter((i) => `${i.name} ${i.description} ${i.nameUr ?? ""} ${i.tags.join(" ")}`.toLowerCase().includes(q))
        : items,
    [q, items]
  );

  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-section]")];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive((vis[0].target as HTMLElement).dataset.section!);
      },
      { rootMargin: "-120px 0px -65% 0px" }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [q, categories]);

  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active]);

  const jump = (id: string) => {
    const el = document.querySelector(`[data-section="${id}"]`);
    if (el) window.scrollTo({ top: (el as HTMLElement).getBoundingClientRect().top + window.scrollY - 112, behavior: "smooth" });
  };

  const showUrToggle = venue.languages.includes("ur");

  return (
    <div className="pb-28">
      {/* Cover */}
      <div className="relative h-40" style={{ backgroundColor: venue.coverColor }}>
        {venue.coverPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={venue.coverPhoto} alt="" className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(circle at 20% 30%, rgba(255,255,255,.16), transparent 55%)" }} />
      </div>
      <div className="relative z-10 -mt-9 flex items-end gap-3 px-[18px]">
        <div className="grid h-[70px] w-[70px] place-items-center rounded-2xl border-[3px] border-white bg-espresso font-serif text-[24px] text-white">
          <span className="num font-serif">{venue.logoText}</span>
        </div>
        <div className="ms-auto flex items-center gap-2 pb-1">
          {showUrToggle && (
            <div className="flex rounded-full bg-stone p-[3px]" dir="ltr" role="group" aria-label="Language">
              <button onClick={() => setLang("en")} aria-pressed={lang === "en"} className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${lang === "en" ? "bg-espresso text-white" : "text-ink-2"}`}>
                EN
              </button>
              <button onClick={() => setLang("ur")} aria-pressed={lang === "ur"} className={`urdu rounded-full px-3 pb-1.5 text-[12px] ${lang === "ur" ? "bg-espresso text-white" : "text-ink-2"}`}>
                اردو
              </button>
            </div>
          )}
          <span className="rounded-full bg-espresso px-3 py-1.5 text-[12px] font-semibold text-white">
            {context.mode === "table" ? (
              <>
                {t.table} <span className="num">{context.tableLabel}</span> · {trTerm(lang, context.areaName)}
              </>
            ) : (
              t.pickup
            )}
          </span>
        </div>
      </div>
      <div className="px-[18px] pt-2.5">
        <h1 className="font-serif text-[30px] leading-[1.1]">{venue.name}</h1>
        <p className="mt-1 text-[13px] text-muted">
          {trTerm(lang, venue.tagline)} · {status.openNow ? trTerm(lang, status.openLabel) : <span className="font-semibold text-paprika-dark">{status.openLabel}</span>}
          {venue.wifi && (
            <>
              {" "}
              · {t.wifi}: <span className="num">{venue.wifi}</span>
            </>
          )}
        </p>
      </div>

      {/* Status banners */}
      {(status.ordering !== "open" || !status.openNow || areaClosed) && (
        <div className="mx-[18px] mt-3 rounded-2xl bg-espresso p-4 text-white">
          <div className="flex items-center gap-2 text-[12px] font-bold tracking-wider text-[#FCA5A5]">
            <span className="h-2 w-2 rounded-full bg-late" />
            {areaClosed
              ? `${context.mode === "table" ? context.areaName.toUpperCase() : ""} ${t.orderingClosed.toUpperCase()}`
              : status.ordering === "paused"
                ? t.orderingPaused.toUpperCase()
                : status.ordering === "closed"
                  ? t.orderingClosed.toUpperCase()
                  : t.closedNow.toUpperCase()}
          </div>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#F3EEEA]">
            {areaClosed && context.mode === "table"
              ? context.areaMessage
              : status.ordering !== "open"
                ? status.message
                : `${venue.name} · ${status.openLabel}. You can browse the menu now.`}
          </p>
        </div>
      )}
      {canOrder && status.busy.on && (
        <div className="mx-[18px] mt-3 flex items-center gap-3 rounded-2xl bg-[#FEF3C7] px-4 py-3 text-[13.5px] text-[#78350F]">
          <Icon name="clock" className="h-5 w-5 flex-none" />
          <span>
            {lang === "ur" ? "مصروف وقت" : "Busy right now"} · <b className="num">{status.busy.etaMin} min</b> {status.busy.stationName ? `(${status.busy.stationName})` : ""}
          </span>
        </div>
      )}

      {/* Search */}
      <div className="px-[18px] pt-3">
        <label className="flex items-center gap-2 rounded-xl bg-stone px-3 py-2.5 text-[15px] text-muted">
          <Icon name="search" className="h-4 w-4" />
          <input
            aria-label="Search the menu"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="flex-1 bg-transparent text-espresso outline-none placeholder:text-muted"
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <Icon name="close" className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      {/* Tabs */}
      {!q && (
        <div className="sticky top-0 z-20 mt-3 border-b border-line bg-white/95 backdrop-blur">
          <div ref={tabsRef} className="no-scrollbar flex gap-1.5 overflow-x-auto px-[18px] py-2.5">
            {specials.length > 0 && (
              <button data-tab="specials" onClick={() => jump("specials")} className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold ${active === "specials" ? "bg-paprika text-white" : "bg-stone text-espresso"}`}>
                {lang === "ur" ? "خاص" : "Specials"}
              </button>
            )}
            {categories.map((c) => (
              <button
                key={c.id}
                data-tab={c.id}
                onClick={() => jump(c.id)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] ${active === c.id ? "bg-paprika font-semibold text-white" : "bg-stone font-medium text-espresso"}`}
              >
                {L(c.name, c.nameUr)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Specials row */}
      {!q && specials.length > 0 && (
        <section data-section="specials" className="px-[18px] pt-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-[22px]">{t.specials}</h2>
            <button onClick={onSpecials} className="text-[12.5px] font-semibold text-paprika">
              {lang === "ur" ? "تفصیل" : "Details"}
            </button>
          </div>
          <div className="no-scrollbar -mx-[18px] mt-2.5 flex gap-2.5 overflow-x-auto px-[18px]">
            {specials.map((s) => {
              const it = items.find((i) => i.id === s.itemId);
              return (
                <button key={s.id} onClick={() => it && onOpen(it)} className="w-[160px] shrink-0 overflow-hidden rounded-2xl border border-line text-start">
                  <FoodPhoto src={s.photo} color={s.photoColor} alt={s.title} rounded="" className="h-[88px] w-full" />
                  <div className="px-2.5 py-2">
                    <div className="line-clamp-2 text-[13px] leading-snug font-semibold">{s.title}</div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="num text-[13px] font-bold text-paprika">{money(s.price)}</span>
                      {s.originalPrice > s.price && <span className="num text-[11.5px] text-muted line-through">{money(s.originalPrice)}</span>}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted">{s.left != null ? `${s.left} left · ` : ""}{trTerm(lang, s.untilLabel)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Items */}
      {q ? (
        <section className="px-[18px] pt-3">
          <p className="text-[13px] text-muted">
            {filtered.length} {filtered.length === 1 ? t.item : t.items}
          </p>
          {filtered.map((i) => (
            <ItemRow key={i.id} item={i} L={L} money={money} canOrder={canOrder} onOpen={onOpen} onQuickAdd={onQuickAdd} t={t} />
          ))}
        </section>
      ) : (
        categories.map((c) => {
          const list = items.filter((i) => i.categoryId === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} data-section={c.id} className="px-[18px] pt-5">
              <h2 className="font-serif text-[22px]">{L(c.name, c.nameUr)}</h2>
              {c.scheduleLabel && <p className="text-[12px] text-muted">{c.scheduleLabel}</p>}
              {list.map((i) => (
                <ItemRow key={i.id} item={i} L={L} money={money} canOrder={canOrder} onOpen={onOpen} onQuickAdd={onQuickAdd} t={t} />
              ))}
            </section>
          );
        })
      )}

      <footer className="px-[18px] pt-10 pb-6 text-center text-[12px] text-muted">
        <p>{venue.address}</p>
        {context.mode === "table" && venue.pickupEnabled && (
          <a href={`/v/${venue.slug}/pickup`} className="mt-2 inline-block font-semibold text-paprika">
            {lang === "ur" ? "پک اپ آرڈر" : "Ordering for pickup instead?"}
          </a>
        )}
        {venue.loyaltyEnabled && (
          <a href={`/v/${venue.slug}/loyalty`} className="ms-3 mt-2 inline-block font-semibold text-paprika">
            {t.loyalty}
          </a>
        )}
        <p className="mt-4 text-faint">Ordering by TableTap</p>
      </footer>
    </div>
  );
}

function ItemRow({
  item,
  L,
  money,
  canOrder,
  onOpen,
  onQuickAdd,
  t,
}: {
  item: GuestItem;
  L: (en: string, ur: string | null) => string;
  money: (v: number) => string;
  canOrder: boolean;
  onOpen: (i: GuestItem) => void;
  onQuickAdd: (i: GuestItem) => void;
  t: (typeof DICTS)["en"];
}) {
  const tagStyle = (tag: string) =>
    tag === "Spicy" ? "bg-paprika-soft text-paprika-dark" : tag === "Vegan" || tag === "Veg" ? "bg-[#E8F3E4] text-[#2F5D24]" : "bg-stone text-ink-2";
  return (
    <div className={`flex gap-3 border-b border-line-2 py-3.5 ${!item.available ? "opacity-55" : ""}`}>
      <button onClick={() => onOpen(item)} className="min-w-0 flex-1 text-start">
        <div className="font-serif text-[17.5px] leading-snug">{L(item.name, item.nameUr)}</div>
        <div className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">{L(item.description, item.descriptionUr)}</div>
        {(item.tags.length > 0 || item.specialId) && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {item.specialId && <span className="rounded-full bg-paprika px-2 py-0.5 text-[11px] font-semibold text-white">{L("Special", "خاص")}</span>}
            {item.tags.map((tag) => (
              <span key={tag} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tagStyle(tag)}`}>
                {L(tag, trTerm("ur", tag))}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="num font-semibold">{money(item.price)}</span>
          {item.specialId && item.basePrice !== item.price && <span className="num text-[12.5px] text-muted line-through">{money(item.basePrice)}</span>}
          {!item.available && <span className="text-[12.5px] font-semibold text-paprika-dark">{t.soldOut}</span>}
        </div>
      </button>
      <div className="relative flex-none">
        <button onClick={() => onOpen(item)} aria-label={`View ${item.name}`}>
          <FoodPhoto src={item.photo} color={item.photoColor} alt={item.name} className="h-24 w-24" />
        </button>
        {item.available && canOrder && (
          <button
            onClick={() => onQuickAdd(item)}
            aria-label={`Add ${item.name}`}
            className="absolute -right-1.5 -bottom-1.5 grid h-9 w-9 place-items-center rounded-full border-[3px] border-white bg-paprika text-white rtl:-left-1.5 rtl:right-auto"
          >
            <Icon name="plus" className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- Popups --------------------------------- */

function SpecialsPopup({ payload, money, onClose, onAdd }: { payload: GuestPayload; money: (v: number) => string; onClose: () => void; onAdd: (itemId: string) => void }) {
  const list = payload.specials.filter((s) => s.popup).length ? payload.specials.filter((s) => s.popup) : payload.specials;
  const [i, setI] = useState(0);
  const s = list[i];
  if (!s) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button aria-label="Close" className="anim-fade absolute inset-0 bg-espresso/65" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Today's specials" className="anim-pop relative w-full max-w-[440px] overflow-hidden rounded-[22px] bg-white shadow-2xl">
        <div className="relative">
          <FoodPhoto src={s.photo} color={s.photoColor} alt={s.title} rounded="" className="h-60 w-full" />
          <span className="absolute top-3.5 left-3.5 rounded-full bg-paprika px-2.5 py-1 text-[12px] font-bold tracking-wide text-white">TODAY&apos;S SPECIAL</span>
          <button aria-label="Close" onClick={onClose} className="absolute top-2.5 right-2.5 grid h-10 w-10 place-items-center rounded-full bg-white/95">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 pt-4 pb-5">
          <div className="text-[12px] font-semibold tracking-wide text-muted">{s.whenLabel.toUpperCase()}</div>
          <h2 className="mt-1.5 font-serif text-[28px] leading-[1.1]">{s.title}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.description}</p>
          <div className="mt-4 flex items-center gap-2.5">
            <span className="num text-[22px] font-bold">{money(s.price)}</span>
            {s.originalPrice > s.price && <span className="num text-[13px] text-muted line-through">{money(s.originalPrice)}</span>}
            {s.left != null && <span className="ms-auto rounded-full bg-paprika-soft px-2.5 py-1 text-[12px] font-semibold text-paprika-dark">{s.left} left</span>}
          </div>
          <button onClick={() => onAdd(s.itemId)} className="mt-4 h-[52px] w-full rounded-2xl bg-paprika text-[16px] font-semibold text-white">
            Add to order
          </button>
          <div className="mt-1.5 flex items-center justify-between">
            <button onClick={onClose} className="h-11 font-medium text-ink-2">
              See the full menu
            </button>
            {list.length > 1 && (
              <div className="flex items-center gap-1.5">
                {list.map((_, j) => (
                  <button key={j} aria-label={`Special ${j + 1}`} onClick={() => setI(j)} className={`h-2 rounded-full transition-all ${j === i ? "w-5 bg-espresso" : "w-2 bg-field"}`} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BusySheet({ eta, station, onAccept, onClose }: { eta: number; station: string | null; onAccept: () => void; onClose: () => void }) {
  const t = DICTS.en;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label="Close" className="anim-fade absolute inset-0 bg-espresso/60" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t.busyTitle} className="anim-sheet relative w-full max-w-[480px] rounded-t-3xl bg-white px-6 pt-3.5 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-field" />
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#FEF3C7]">
          <Icon name="clock" className="h-7 w-7" stroke="#B45309" />
        </div>
        <h2 className="mt-3.5 font-serif text-[28px] leading-[1.1]">{t.busyTitle}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{t.busyBody}</p>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="num font-mono text-[34px] font-bold text-[#B45309]">{eta} min</span>
          {station && <span className="text-[14px] text-muted">{station}</span>}
        </div>
        <p className="mt-2 text-[13px] text-muted">{t.busyKeep}</p>
        <button onClick={onAccept} className="mt-5 h-[54px] w-full rounded-2xl bg-paprika text-[16px] font-semibold text-white">
          {t.accept}
        </button>
        <button onClick={onClose} className="mt-1 h-11 w-full font-medium text-ink-2">
          {t.justBrowse}
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------- Cart ---------------------------------- */

function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex items-center gap-2.5 bg-white/95 px-4 pt-4 pb-2 backdrop-blur">
      <button onClick={onBack} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-xl bg-stone">
        <Icon name="back" className="h-[18px] w-[18px] rtl:rotate-180" />
      </button>
      <h1 className="font-serif text-[25px] leading-tight">{title}</h1>
      <div className="ms-auto">{right}</div>
    </div>
  );
}

function CartView({
  payload,
  cart,
  setCart,
  L,
  money,
  onBack,
  onEdit,
  onContinue,
}: {
  payload: GuestPayload;
  cart: CartLine[];
  setCart: (f: (c: CartLine[]) => CartLine[]) => void;
  L: (en: string, ur: string | null) => string;
  money: (v: number) => string;
  onBack: () => void;
  onEdit: (l: CartLine) => void;
  onContinue: () => void;
}) {
  const { venue, context } = payload;
  const t = DICTS.en;
  const [note, setNote] = useStoredNote(venue.slug);
  const [tip, setTip] = useStoredTip(venue.slug, venue.tipsEnabled ? venue.tipOptions[0] ?? 0 : 0);
  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const totals = computeTotals(venue, subtotal, { type: context.mode, tipPct: venue.tipsEnabled ? tip : 0 });
  const setQty = (key: string, d: number) =>
    setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: Math.max(0, Math.min(20, l.qty + d)) } : l)).filter((l) => l.qty > 0));

  if (!cart.length)
    return (
      <div>
        <TopBar title={t.yourOrder} onBack={onBack} />
        <div className="px-6 pt-24 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-stone">
            <Icon name="bag" className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-[24px]">{t.emptyCart}</h2>
          <p className="mt-1 text-muted">{t.emptyCartSub}</p>
          <button onClick={onBack} className="mt-6 h-12 rounded-2xl bg-paprika px-6 font-semibold text-white">
            {t.backToMenu}
          </button>
        </div>
      </div>
    );

  return (
    <div className="pb-32">
      <TopBar
        title={t.yourOrder}
        onBack={onBack}
        right={
          <span className="flex items-center gap-1.5 rounded-full bg-espresso px-2.5 py-1.5 text-[12px] font-semibold text-white">
            {context.mode === "table" ? (
              <>
                <Icon name="lock" className="h-3 w-3" stroke="#fff" />
                {t.table} <span className="num">{context.tableLabel}</span>
              </>
            ) : (
              t.pickup
            )}
          </span>
        }
      />
      <div className="px-[18px]">
        {cart.map((l) => (
          <div key={l.key} className="flex gap-3 border-b border-line-2 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{L(l.name, l.nameUr)}</div>
              {(l.modifierNames.length > 0 || l.notes) && (
                <div className="mt-0.5 text-[12.5px] text-muted">
                  {[...l.modifierNames, l.notes && `“${l.notes}”`].filter(Boolean).join(" · ")}
                </div>
              )}
              <button onClick={() => onEdit(l)} className="mt-1.5 text-[13px] font-semibold text-paprika">
                {t.edit}
              </button>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="num font-semibold">{money(l.unitPrice * l.qty)}</span>
              <div className="flex h-9 items-center rounded-xl border border-field font-mono text-[13px] font-bold">
                <button aria-label={l.qty === 1 ? t.remove : "Decrease"} onClick={() => setQty(l.key, -1)} className="grid h-full w-9 place-items-center">
                  {l.qty === 1 ? <Icon name="trash" className="h-4 w-4" /> : <Icon name="minus" className="h-3.5 w-3.5" />}
                </button>
                <span className="num w-5 text-center">{l.qty}</span>
                <button aria-label="Increase" onClick={() => setQty(l.key, 1)} className="grid h-full w-9 place-items-center">
                  <Icon name="plus" className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
        <button onClick={onBack} className="mt-3 text-[14px] font-semibold text-paprika">
          + Add more items
        </button>

        <label className="mt-5 block text-[14px] font-semibold">
          {t.orderNote}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder={t.orderNotePlaceholder}
            className="mt-1.5 block w-full rounded-xl border border-field px-3 py-3 text-[15px] font-normal outline-none focus:border-espresso"
          />
        </label>

        {venue.tipsEnabled && (
          <>
            <div className="mt-5 text-[14px] font-semibold">{t.addTip}</div>
            <div className="mt-2 flex gap-2">
              {[0, ...venue.tipOptions].map((p) => (
                <button
                  key={p}
                  onClick={() => setTip(p)}
                  aria-pressed={tip === p}
                  className={`h-11 flex-1 rounded-xl border text-[14px] font-medium ${tip === p ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}
                >
                  {p === 0 ? t.noTip : `${p}%`}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="mt-5 border-t border-dashed border-field pt-3">
          <Row label={t.subtotal} value={money(totals.subtotal)} />
          {totals.service > 0 && <Row label={`${t.service} (${bpToPct(venue.serviceBp)})`} value={money(totals.service)} />}
          {!venue.pricesIncludeTax && <Row label={`${venue.taxName} (${bpToPct(venue.taxBp)})`} value={money(totals.tax)} />}
          {totals.tip > 0 && <Row label={`${t.tip} (${tip}%)`} value={money(totals.tip)} />}
          {venue.pricesIncludeTax && <p className="py-1 text-[12px] text-muted">{t.pricesInclude} {venue.taxName}</p>}
          <div className="mt-1.5 flex justify-between text-[18px] font-bold">
            <span>{t.total}</span>
            <span className="num font-mono">{money(totals.total)}</span>
          </div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] bg-gradient-to-t from-white via-white to-white/0 px-4 pt-4 pb-[max(18px,env(safe-area-inset-bottom))]">
        <button onClick={onContinue} className="h-14 w-full rounded-2xl bg-paprika text-[16px] font-semibold text-white">
          {t.continuePayment}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1 text-[14px] text-ink-2">
      <span>{label}</span>
      <span className="num">{value}</span>
    </div>
  );
}

function useStoredNote(slug: string) {
  return useStored<string>(`tt-note:${slug}`, "");
}
function useStoredTip(slug: string, def: number) {
  return useStored<number>(`tt-tip:${slug}`, def);
}

/* -------------------------------- Checkout -------------------------------- */

type Slot = { at: string; label: string; left: number };

function CheckoutView({
  payload,
  cart,
  money,
  onBack,
  onPlaced,
}: {
  payload: GuestPayload;
  cart: CartLine[];
  money: (v: number) => string;
  onBack: () => void;
  onPlaced: (id: string, k: string) => void;
}) {
  const { venue, context } = payload;
  const t = DICTS.en;
  const [note] = useStoredNote(venue.slug);
  const [tip] = useStoredTip(venue.slug, venue.tipsEnabled ? venue.tipOptions[0] ?? 0 : 0);
  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const totals = computeTotals(venue, subtotal, { type: context.mode, tipPct: venue.tipsEnabled ? tip : 0 });
  const methods = venue.paymentMethods.filter((m) => !(context.mode === "pickup" && m === "cash"));
  const [method, setMethod] = useState<string>(methods.includes("card") && venue.region !== "pk" ? "card" : methods[0]);
  const [card, setCard] = useState<CardState>(emptyCard);
  const [details, setDetails] = useStored(`tt-details`, { name: "", phone: "", email: "" });
  const [slotMode, setSlotMode] = useState<"asap" | "slot">("asap");
  const [slot, setSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (context.mode !== "pickup") return;
    fetch(`/api/v/${venue.slug}/slots`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setSlots(j.slots ?? []))
      .catch(() => setSlots([]));
  }, [context.mode, venue.slug]);

  const meta: Record<string, { title: string; sub: string; icon: string }> = {
    card: { title: t.payCard, sub: t.payCardSub, icon: "card" },
    counter: { title: t.payCounter, sub: t.payCounterSub, icon: "bag" },
    cash: { title: t.payCash, sub: t.payCashSub, icon: "cash" },
    wallet: { title: t.payWallet, sub: t.payWalletSub, icon: "phone" },
  };

  const submit = async () => {
    setError(null);
    let cardPayload: { last4: string; brand: string } | undefined;
    if (method === "card") {
      const v = validateCard(card);
      if (!v.ok) {
        setError({ field: v.field, message: v.message });
        return;
      }
      cardPayload = { last4: v.last4, brand: v.brand };
    }
    if (context.mode === "pickup") {
      if (!details.name.trim()) return setError({ field: "name", message: "Please add your name for the pickup order." });
      if (details.phone.replace(/\D/g, "").length < 7) return setError({ field: "phone", message: "Please add a mobile number." });
      if (slotMode === "slot" && !slot) return setError({ field: "slot", message: "Please choose a pickup time." });
    }
    setBusy(true);
    try {
      if (method === "card") await new Promise((r) => setTimeout(r, 1100));
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          venueSlug: venue.slug,
          type: context.mode,
          tableToken: context.mode === "table" ? context.tableToken : undefined,
          pickupSlot: context.mode === "pickup" ? (slotMode === "asap" ? "asap" : slot) : undefined,
          name: details.name || undefined,
          phone: details.phone || undefined,
          email: details.email || undefined,
          note: note || undefined,
          tipPct: venue.tipsEnabled ? tip : 0,
          lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty, modifierIds: l.modifierIds, notes: l.notes || undefined })),
          payment: { method, card: cardPayload },
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError({ field: j.field, message: j.error ?? "Something went wrong." });
        setBusy(false);
        return;
      }
      onPlaced(j.id, j.guestToken);
    } catch {
      setError({ message: "You seem to be offline. Please check your connection and try again." });
      setBusy(false);
    }
  };

  const inputCls = (f: string) =>
    `mt-1.5 block w-full rounded-xl border px-3 py-3 text-[15px] font-normal outline-none focus:border-espresso ${error?.field === f ? "border-paprika" : "border-field"}`;

  return (
    <div className="pb-36">
      <TopBar title={context.mode === "pickup" ? t.whenReady : t.howPay} onBack={onBack} />
      <div className="px-[18px]">
        <div className="mt-1.5 flex items-center justify-between rounded-2xl bg-stone px-4 py-3.5">
          <div className="text-[13px] text-muted">
            <div>
              {venue.name} · {context.mode === "table" ? `${t.table} ${context.tableLabel}` : t.pickup}
            </div>
            <div className="mt-0.5">
              {cart.reduce((s, l) => s + l.qty, 0)} {t.items}
              {totals.service + totals.tip > 0 ? " · incl. service + tip" : ""}
            </div>
          </div>
          <div className="num font-mono text-[20px] font-bold">{money(totals.total)}</div>
        </div>

        {context.mode === "pickup" && (
          <>
            <div className="mt-4 flex rounded-2xl bg-stone p-1">
              <button onClick={() => setSlotMode("asap")} aria-pressed={slotMode === "asap"} className={`h-11 flex-1 rounded-xl text-[14px] ${slotMode === "asap" ? "bg-white font-semibold shadow-sm" : "font-medium text-ink-2"}`}>
                {t.asap} · ~20 min
              </button>
              <button onClick={() => setSlotMode("slot")} aria-pressed={slotMode === "slot"} className={`h-11 flex-1 rounded-xl text-[14px] ${slotMode === "slot" ? "bg-white font-semibold shadow-sm" : "font-medium text-ink-2"}`}>
                {t.schedule}
              </button>
            </div>
            {slotMode === "slot" && (
              <>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-semibold">{t.today}</span>
                  <span className="text-[12.5px] text-muted">15-min slots</span>
                </div>
                {slots == null ? (
                  <div className="mt-3 flex justify-center text-muted">
                    <Spinner />
                  </div>
                ) : slots.length === 0 ? (
                  <p className="mt-2 text-[14px] text-muted">{t.noSlots}</p>
                ) : (
                  <div className="mt-2.5 grid grid-cols-4 gap-2">
                    {slots.map((s) => {
                      const full = s.left <= 0;
                      const on = slot === s.at;
                      return (
                        <button
                          key={s.at}
                          disabled={full}
                          onClick={() => setSlot(s.at)}
                          aria-pressed={on}
                          className={`flex h-[52px] flex-col items-center justify-center rounded-xl border text-[14px] font-semibold ${on ? "border-paprika bg-paprika text-white" : full ? "border-line bg-stone text-faint" : "border-field bg-white"}`}
                        >
                          <span className="num font-mono">{s.label}</span>
                          <small className={`text-[10.5px] font-medium ${on ? "text-[#FFE4E6]" : "text-muted"}`}>{full ? t.full : on ? t.selected : `${s.left} ${t.left}`}</small>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            <div className="mt-5 font-semibold">{t.yourDetails}</div>
            <label className="mt-3 block text-[13.5px] font-semibold">
              {t.name}
              <input value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} autoComplete="name" className={inputCls("name")} />
            </label>
            <label className="mt-3 block text-[13.5px] font-semibold">
              {t.mobile}
              <input value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} inputMode="tel" autoComplete="tel" className={`${inputCls("phone")} num`} />
            </label>
            <p className="mt-1.5 text-[12.5px] text-muted">{t.weMessage}</p>
          </>
        )}

        {context.mode === "table" && venue.loyaltyEnabled && (
          <label className="mt-4 block text-[13.5px] font-semibold">
            Mobile for your stamp card <span className="font-normal text-muted">(optional)</span>
            <input
              value={details.phone}
              onChange={(e) => setDetails({ ...details, phone: e.target.value })}
              inputMode="tel"
              autoComplete="tel"
              placeholder={venue.region === "pk" ? "0300 1234567" : "07700 900123"}
              className={`${inputCls("phone")} num`}
            />
            <span className="mt-1 block text-[12px] font-normal text-muted">
              1 stamp per order over {money(venue.loyaltyMinOrder)} · {venue.loyaltyTarget} stamps = {venue.loyaltyReward}
            </span>
          </label>
        )}

        <div className="mt-5 font-semibold">{context.mode === "pickup" ? t.howPay : "Payment"}</div>
        <div role="radiogroup" className="mt-1">
          {methods.map((m) => {
            const on = method === m;
            const info = meta[m];
            return (
              <div key={m}>
                <button
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setMethod(m);
                    setError(null);
                  }}
                  className={`mt-2.5 flex w-full items-center gap-3.5 rounded-2xl border-[1.5px] bg-white p-4 text-start ${on ? "border-paprika shadow-[0_0_0_3px_#FDE7E9]" : "border-field"}`}
                >
                  <span className={`grid h-11 w-11 flex-none place-items-center rounded-xl ${on ? "bg-paprika-soft" : "bg-stone"}`}>
                    <Icon name={info.icon} className="h-[22px] w-[22px]" stroke={on ? "#D7263D" : "#231A17"} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[16px] font-semibold">{info.title}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">{info.sub}</span>
                  </span>
                  <span className={`h-[22px] w-[22px] flex-none rounded-full border-2 ${on ? "border-[7px] border-paprika" : "border-[#BDB6B1]"}`} />
                </button>
                {on && m === "card" && (
                  <div className="anim-fade mt-2.5">
                    <CardForm value={card} onChange={setCard} error={error && ["number", "exp", "cvc", "name"].includes(error.field ?? "") ? error : null} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <label className="mt-5 block text-[13.5px] font-semibold">
          {t.email}
          <input
            value={details.email}
            onChange={(e) => setDetails({ ...details, email: e.target.value })}
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputCls("email")}
          />
        </label>

        {error && !["number", "exp", "cvc", "name"].includes(error.field ?? "") && (
          <p className="mt-4 rounded-xl bg-paprika-soft px-3.5 py-3 text-[14px] font-medium text-paprika-dark">{error.message}</p>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] bg-gradient-to-t from-white via-white to-white/0 px-4 pt-4 pb-[max(18px,env(safe-area-inset-bottom))]">
        <button
          onClick={submit}
          disabled={busy}
          className="flex h-14 w-full items-center justify-between rounded-2xl bg-paprika px-5 text-[16px] font-semibold text-white disabled:opacity-80"
        >
          {busy ? (
            <span className="flex w-full items-center justify-center gap-2.5">
              <Spinner /> {method === "card" ? "Processing payment…" : "Sending to the kitchen…"}
            </span>
          ) : (
            <>
              <span>{method === "card" ? t.payAndPlace : t.placeOrder}</span>
              <span className="num font-mono">{money(totals.total)}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
