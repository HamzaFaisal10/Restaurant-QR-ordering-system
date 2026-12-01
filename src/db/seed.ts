import bcrypt from "bcryptjs";
import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { getDb, execRaw } from "./index";
import * as t from "./schema";
import { SCHEMA_SQL, TABLES } from "./migration-sql";
import { SEED_VENUES, DEFAULT_PASSWORD, type SeedVenue } from "./seed-data";
import { computeTotals } from "@/lib/pricing";
import { rng, shortToken, uid, zonedParts, zonedTimeToUtc, toMinutes } from "@/lib/util";

type Rand = () => number;

type GenItem = {
  id: string;
  name: string;
  price: number;
  stationId: string | null;
  weight: number;
  defaults: { name: string; priceDelta: number }[];
};
type GenCtx = {
  venue: t.Venue;
  items: GenItem[];
  tableIds: string[];
  hours: Map<number, { open: number; close: number }>;
  ordersPerDay: [number, number];
};

const FIRST = ["Priya", "Omar", "Sam", "Leah", "Ali", "Hassan", "Emma", "Zara", "Noah", "Maya", "Sara", "Daniyal", "Fatima", "Tom", "Amir", "Chloe", "Ravi", "Hina"];

function pick<T>(r: Rand, arr: T[]) {
  return arr[Math.floor(r() * arr.length)];
}
function weightedPick(r: Rand, items: GenItem[]) {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let x = r() * total;
  for (const i of items) {
    x -= i.weight;
    if (x <= 0) return i;
  }
  return items[items.length - 1];
}

/** Hour-of-day demand curve (0..1) for the venue's region. */
function demand(region: string, minuteOfDay: number) {
  const h = minuteOfDay / 60;
  const bump = (c: number, w: number) => Math.exp(-((h - c) ** 2) / (2 * w * w));
  if (region === "pk") return (h < 6 ? 0.3 : 1) * (0.25 + 0.5 * bump(9, 1.2) + 0.9 * bump(18.5, 1.6) + 0.8 * bump(22, 1.3));
  return (h < 7 ? 0.08 : 1) * (0.15 + 0.9 * bump(13, 1.1) + 1 * bump(19.5, 1.5));
}

type NewOrder = typeof t.orders.$inferInsert;
type NewLine = typeof t.orderItems.$inferInsert;

function buildOrder(ctx: GenCtx, r: Rand, createdAt: Date, code: string, status: string, isSeed = true) {
  const { venue } = ctx;
  const type: "table" | "pickup" = r() < 0.27 && venue.pickupEnabled ? "pickup" : "table";
  const lineCount = 1 + Math.floor(r() * r() * 5);
  const lines: NewLine[] = [];
  const orderId = uid("ord");
  const used = new Set<string>();
  for (let i = 0; i < lineCount; i++) {
    const it = weightedPick(r, ctx.items);
    if (used.has(it.id)) continue;
    used.add(it.id);
    const qty = r() < 0.18 ? 2 : 1;
    const unit = it.price + it.defaults.reduce((s, m) => s + m.priceDelta, 0);
    lines.push({
      id: uid("li"),
      orderId,
      venueId: venue.id,
      itemId: it.id,
      name: it.name,
      qty,
      unitPrice: unit,
      modifiers: it.defaults,
      stationId: it.stationId,
      stationStatus: status === "served" || status === "collected" ? "served" : "new",
    });
  }
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const tipPct = venue.tipsEnabled && r() < 0.45 ? pick(r, venue.tipOptions) : 0;
  const totals = computeTotals(venue, subtotal, { type, tipPct });
  const methods = venue.paymentMethods;
  let paymentMethod: string;
  if (venue.region === "pk") paymentMethod = r() < 0.55 ? "counter" : r() < 0.6 ? "cash" : methods.includes("wallet") && r() < 0.7 ? "wallet" : "card";
  else paymentMethod = r() < 0.64 ? "card" : r() < 0.75 ? "counter" : "cash";
  if (!methods.includes(paymentMethod as t.PaymentMethod)) paymentMethod = methods[0];
  const done = status === "served" || status === "collected";
  const prep = 8 + Math.floor(r() * 14);
  const order: NewOrder = {
    id: orderId,
    venueId: venue.id,
    code,
    type,
    tableId: type === "table" ? pick(r, ctx.tableIds) : null,
    pickupAt: type === "pickup" ? new Date(createdAt.getTime() + (15 + Math.floor(r() * 4) * 15) * 60000) : null,
    customerName: type === "pickup" ? pick(r, FIRST) : null,
    phone: type === "pickup" || r() < 0.2 ? fakePhone(venue.region, r) : null,
    status: type === "pickup" && done ? "collected" : status,
    subtotal: totals.subtotal,
    service: totals.service,
    tax: totals.tax,
    tip: totals.tip,
    total: totals.total,
    paymentMethod,
    paymentStatus: done || paymentMethod === "card" ? "paid" : "unpaid",
    cardBrand: paymentMethod === "card" ? (r() < 0.6 ? "Visa" : "Mastercard") : null,
    cardLast4: paymentMethod === "card" ? "4242" : null,
    guestToken: shortToken(16),
    isSeed,
    createdAt,
    readyAt: done ? new Date(createdAt.getTime() + prep * 60000) : null,
    completedAt: done ? new Date(createdAt.getTime() + (prep + 4) * 60000) : null,
  };
  if (done) for (const l of lines) l.bumpedAt = order.completedAt!;
  return { order, lines };
}

function fakePhone(region: string, r: Rand) {
  // Numbers from reserved / drama ranges, never real subscribers.
  if (region === "pk") return `0300 0${Math.floor(100000 + r() * 899999)}`;
  return `07700 900${String(Math.floor(r() * 999)).padStart(3, "0")}`;
}

/** Generate completed historical orders between two instants, within opening hours. */
function generateHistory(ctx: GenCtx, from: Date, to: Date, seq: { n: number }, seedBase: number) {
  const out: { order: NewOrder; lines: NewLine[] }[] = [];
  const tz = ctx.venue.timezone;
  const DAY = 86400000;
  let cursor = new Date(from);
  while (cursor < to) {
    const local = zonedParts(cursor, tz);
    const hours = ctx.hours.get(local.weekday);
    const dayStart = zonedTimeToUtc(local.date, 0, tz);
    const dayEnd = new Date(dayStart.getTime() + DAY);
    if (hours) {
      const r = rng(seedBase + Number(local.date.replaceAll("-", "")));
      const weekend = local.weekday === 5 || local.weekday === 6;
      const [lo, hi] = ctx.ordersPerDay;
      const target = Math.round((lo + r() * (hi - lo)) * (weekend ? 1.45 : 1));
      // Build a deterministic list of timestamps for the whole day, keep those in [from, to).
      const span = hours.close - hours.open;
      const stamps: number[] = [];
      let guard = 0;
      while (stamps.length < target && guard++ < target * 30) {
        const m = hours.open + r() * span;
        if (r() < demand(ctx.venue.region, m) / 1.3) stamps.push(m);
      }
      stamps.sort((a, b) => a - b);
      for (const m of stamps) {
        const at = new Date(dayStart.getTime() + m * 60000 + Math.floor(r() * 59000));
        const orderRand = rng(seedBase + Math.floor(at.getTime() / 1000));
        if (at < from || at >= to) continue;
        seq.n += 1;
        out.push(buildOrder(ctx, orderRand, at, `A-${seq.n}`, "served"));
      }
    }
    cursor = dayEnd;
  }
  return out;
}

async function insertChunked<T extends Record<string, unknown>>(table: Parameters<Awaited<ReturnType<typeof getDb>>["insert"]>[0], rows: T[], size = 300) {
  const db = await getDb();
  for (let i = 0; i < rows.length; i += size) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.insert(table).values(rows.slice(i, i + size) as any);
  }
}

export async function resetDatabase() {
  for (const n of TABLES) await execRaw(`DROP TABLE IF EXISTS "${n}" CASCADE`);
  await execRaw(SCHEMA_SQL);
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 8);
  const summary: Record<string, number> = {};
  for (const [vi, sv] of SEED_VENUES.entries()) {
    summary[sv.slug] = await seedVenue(sv, passwordHash, 1000 + vi * 7919);
  }
  return summary;
}

async function seedVenue(sv: SeedVenue, passwordHash: string, seedBase: number) {
  const db = await getDb();
  const venueId = uid("ven");
  const now = new Date();
  const venueRow: typeof t.venues.$inferInsert = {
    id: venueId,
    slug: sv.slug,
    name: sv.name,
    tagline: sv.tagline,
    city: sv.city,
    address: sv.address,
    phone: sv.phone,
    wifi: sv.wifi,
    logoText: sv.logoText,
    coverColor: sv.coverColor,
    region: sv.region,
    currency: sv.currency,
    locale: sv.locale,
    timezone: sv.timezone,
    taxName: sv.taxName,
    taxBp: sv.taxBp,
    pricesIncludeTax: sv.pricesIncludeTax,
    serviceBp: sv.serviceBp,
    serviceEnabled: sv.serviceEnabled,
    tipsEnabled: sv.tipsEnabled,
    tipOptions: sv.tipOptions,
    paymentMethods: sv.paymentMethods,
    languages: sv.languages,
    loyaltyTarget: sv.loyaltyTarget,
    loyaltyMinOrder: sv.loyaltyMinOrder,
    loyaltyReward: sv.loyaltyReward,
    slotCapacity: sv.slotCapacity,
    statusMessage:
      sv.region === "pk"
        ? "We've paused online orders for a few minutes. Please order at the counter."
        : "We've paused online orders for a few minutes while the kitchen catches up. Please ask your server if you need anything.",
  };
  await db.insert(t.venues).values(venueRow);

  // Accounts (owner + managers)
  for (const [i, person] of [sv.owner, ...sv.managers].entries()) {
    const accountId = uid("acc");
    await db.insert(t.accounts).values({ id: accountId, name: person.name, email: person.email, passwordHash });
    await db.insert(t.venueMembers).values({ accountId, venueId, role: i === 0 ? "owner" : "manager" });
  }
  // PIN staff
  const staffRows = await Promise.all(
    sv.staff.map(async (s) => ({ id: uid("stf"), venueId, name: s.name, role: s.role, pinHash: await bcrypt.hash(s.pin, 6) }))
  );
  await db.insert(t.staff).values(staffRows);

  await db.insert(t.openingHours).values(sv.hours.map((h) => ({ venueId, day: h.day, open: h.open, close: h.close })));
  await db.insert(t.specialDays).values({ id: uid("sd"), venueId, date: "2026-12-25", label: "Christmas Day", closed: true });

  const stationIds = new Map<string, string>();
  await db.insert(t.stations).values(
    sv.stations.map((s, i) => {
      const id = uid("stn");
      stationIds.set(s.key, id);
      return { id, venueId, name: s.name, kind: s.kind, printerName: s.printer, autoPrint: s.autoPrint, sort: i };
    })
  );

  const tableIds: string[] = [];
  for (const [ai, a] of sv.areas.entries()) {
    const areaId = uid("area");
    await db.insert(t.areas).values({
      id: areaId,
      venueId,
      name: a.name,
      sort: ai,
      closedMessage:
        a.name === "Patio"
          ? "Patio ordering is paused for the rain. Please move inside and scan the QR at your new table."
          : a.name === "Rooftop"
            ? "The rooftop is closed right now. Please move inside and scan the QR at your new table."
            : `${a.name} is closed right now. Please ask a member of staff.`,
    });
    await db.insert(t.tables).values(
      a.tables.map((tb, i) => {
        const id = uid("tbl");
        tableIds.push(id);
        return {
          id,
          venueId,
          areaId,
          label: tb.label,
          seats: tb.seats,
          qrToken: shortToken(8),
          x: tb.x,
          y: tb.y,
          w: tb.w ?? 96,
          h: tb.h ?? 72,
          shape: tb.shape ?? "rect",
          sort: i,
        };
      })
    );
  }

  const itemIds = new Map<string, string>();
  const genItems: GenItem[] = [];
  const catRows: (typeof t.categories.$inferInsert)[] = [];
  const itemRows: (typeof t.items.$inferInsert)[] = [];
  const groupRows: (typeof t.modifierGroups.$inferInsert)[] = [];
  const modRows: (typeof t.modifiers.$inferInsert)[] = [];
  sv.categories.forEach((c, ci) => {
    const categoryId = uid("cat");
    catRows.push({ id: categoryId, venueId, name: c.name, nameUr: c.nameUr, sort: ci, schedule: c.schedule ?? null, isAvailable: c.available ?? true });
    c.items.forEach((it, ii) => {
      const id = uid("itm");
      itemIds.set(it.key, id);
      const stationId = stationIds.get(it.station) ?? null;
      itemRows.push({
        id,
        venueId,
        categoryId,
        name: it.name,
        nameUr: it.nameUr,
        description: it.description,
        descriptionUr: it.descriptionUr,
        price: it.price,
        photoColor: it.color,
        tags: it.tags ?? [],
        allergens: it.allergens ?? [],
        stationId,
        sort: ii,
        isAvailable: !(it.key === "cauli"),
      });
      const defaults: { name: string; priceDelta: number }[] = [];
      (it.groups ?? []).forEach((g, gi) => {
        const groupId = uid("mg");
        groupRows.push({
          id: groupId,
          itemId: id,
          name: g.name,
          nameUr: g.nameUr,
          required: !!g.required,
          minSelect: g.min ?? (g.required ? 1 : 0),
          maxSelect: g.max ?? 1,
          sort: gi,
        });
        g.options.forEach((o, oi) => {
          modRows.push({ id: uid("mod"), groupId, name: o.name, nameUr: o.nameUr, priceDelta: o.price ?? 0, isDefault: !!o.default, sort: oi });
          if (o.default) defaults.push({ name: o.name, priceDelta: o.price ?? 0 });
        });
      });
      genItems.push({ id, name: it.name, price: it.price, stationId, weight: it.popular ?? 3, defaults });
    });
  });
  await insertChunked(t.categories, catRows);
  await insertChunked(t.items, itemRows);
  if (groupRows.length) await insertChunked(t.modifierGroups, groupRows);
  if (modRows.length) await insertChunked(t.modifiers, modRows);

  await db.insert(t.specials).values(
    sv.specials.map((s, i) => ({
      id: uid("spc"),
      venueId,
      itemId: itemIds.get(s.item)!,
      title: s.title,
      description: s.description,
      specialPrice: s.price,
      days: s.days,
      startTime: s.start,
      endTime: s.end,
      popup: s.popup,
      dailyLimit: s.limit ?? null,
      sort: i,
    }))
  );

  // History: 30 days up to 20 minutes ago.
  const [venue] = await db.select().from(t.venues).where(eq(t.venues.id, venueId));
  const ctx: GenCtx = {
    venue,
    items: genItems,
    tableIds,
    hours: new Map(sv.hours.map((h) => [h.day, { open: toMinutes(h.open), close: toMinutes(h.close) }])),
    ordersPerDay: sv.ordersPerDay,
  };
  const historyTo = new Date(now.getTime() - 20 * 60000);
  const from = zonedTimeToUtc(zonedParts(new Date(now.getTime() - 30 * 86400000), venue.timezone).date, 0, venue.timezone);
  const seq = { n: 1000 - 0 };
  // Start numbering so that today's codes land near #A-1040s.
  const history = generateHistory(ctx, from, historyTo, { n: 0 }, seedBase);
  const offset = Math.max(0, 1040 - history.length);
  history.forEach((h, i) => {
    h.order.code = `A-${offset + i + 1}`;
  });
  seq.n = offset + history.length;

  // A handful of refunds for realism.
  const refundRows: (typeof t.refunds.$inferInsert)[] = [];
  const rr = rng(seedBase + 99);
  for (const h of history) {
    if (h.order.paymentMethod === "card" && rr() < 0.012) {
      const amount = Math.min(h.order.total, h.lines[0].unitPrice);
      h.order.refundedAmount = amount;
      h.order.paymentStatus = amount >= h.order.total ? "refunded" : "partially_refunded";
      refundRows.push({ id: uid("ref"), orderId: h.order.id, venueId, amount, reason: "Item sent back", createdAt: h.order.completedAt! });
    }
  }

  // Live orders, kept fresh by refreshLiveSeed().
  const live = [...buildLiveOrders(ctx, seq, seedBase), buildUnpaidTable(ctx, seq, seedBase, tableIds[7])];
  const all = [...history, ...live];
  await insertChunked(t.orders, all.map((x) => x.order));
  await insertChunked(t.orderItems, all.flatMap((x) => x.lines));
  if (refundRows.length) await insertChunked(t.refunds, refundRows);

  // Loyalty cards from repeat phones.
  const phones = new Map<string, number>();
  for (const h of history) if (h.order.phone && h.order.total >= venue.loyaltyMinOrder) phones.set(h.order.phone, (phones.get(h.order.phone) ?? 0) + 1);
  const cards = [...phones.entries()].map(([phone, n]) => ({ venueId, phone, stamps: n % venue.loyaltyTarget, redeemed: Math.floor(n / venue.loyaltyTarget) }));
  if (sv.region === "intl") cards.push({ venueId, phone: "07700 900418", stamps: 2, redeemed: 0 });
  else cards.push({ venueId, phone: "0300 0418418", stamps: 4, redeemed: 0 });
  await insertChunked(t.loyaltyCards, dedupeCards(cards));

  // Assistance requests
  await db.insert(t.assistRequests).values([
    { id: uid("as"), venueId, tableId: tableIds[2], type: "waiter", reason: "Water", createdAt: new Date(now.getTime() - 40000) },
    { id: uid("as"), venueId, tableId: tableIds[7], type: "bill", createdAt: new Date(now.getTime() - 130000) },
  ]);

  await db
    .update(t.venues)
    .set({ orderSeq: seq.n, pickupSeq: 31, historyThrough: historyTo })
    .where(eq(t.venues.id, venueId));
  return all.length;
}

function dedupeCards<T extends { phone: string }>(cards: T[]) {
  const m = new Map<string, T>();
  for (const c of cards) m.set(c.phone, c);
  return [...m.values()];
}

/** Six open orders spread across kitchen states, with fixed ages (minutes). */
function buildLiveOrders(ctx: GenCtx, seq: { n: number }, seedBase: number) {
  const plan: { age: number; state: "new" | "preparing" | "ready"; type?: "pickup" }[] = [
    { age: 1, state: "new" },
    { age: 2, state: "new", type: "pickup" },
    { age: 18, state: "preparing" },
    { age: 9, state: "preparing" },
    { age: 6, state: "preparing" },
    { age: 14, state: "ready" },
  ];
  const now = Date.now();
  return plan.map((p, i) => {
    const r = rng(seedBase + 500 + i);
    seq.n += 1;
    const createdAt = new Date(now - p.age * 60000);
    const built = buildOrder(ctx, r, createdAt, `A-${seq.n}`, p.state === "ready" ? "ready" : p.state === "new" ? "placed" : "preparing");
    const o = built.order;
    if (p.type !== "pickup" && o.type === "pickup") {
      o.type = "table";
      o.tableId = pick(r, ctx.tableIds);
      o.pickupAt = null;
      o.customerName = null;
      o.status = p.state === "ready" ? "ready" : p.state === "new" ? "placed" : "preparing";
    }
    if (p.type === "pickup") {
      o.type = "pickup";
      o.tableId = null;
      o.customerName = pick(r, FIRST);
      o.phone = fakePhone(ctx.venue.region, r);
      o.pickupAt = new Date(now + 15 * 60000);
      o.code = `P-${31}`;
    }
    o.seedOffsetMin = p.age;
    o.paymentStatus = o.paymentMethod === "card" ? "paid" : "unpaid";
    for (const l of built.lines) {
      l.stationStatus = p.state;
      if (p.state !== "new") l.startedAt = new Date(createdAt.getTime() + 60000);
      if (p.state === "ready") l.readyAt = new Date(now - 2 * 60000);
    }
    if (p.state === "ready") o.readyAt = new Date(now - 2 * 60000);
    return built;
  });
}

/** A finished but unpaid table, so the floor screen shows a real bill request. */
function buildUnpaidTable(ctx: GenCtx, seq: { n: number }, seedBase: number, tableId: string) {
  const r = rng(seedBase + 777);
  seq.n += 1;
  const createdAt = new Date(Date.now() - 42 * 60000);
  const built = buildOrder(ctx, r, createdAt, `A-${seq.n}`, "served");
  const o = built.order;
  o.type = "table";
  o.tableId = tableId;
  o.pickupAt = null;
  o.customerName = null;
  o.status = "served";
  o.paymentMethod = "counter";
  o.paymentStatus = "unpaid";
  o.cardBrand = null;
  o.cardLast4 = null;
  o.seedOffsetMin = 42;
  return built;
}

/**
 * Keeps the seeded sample tickets looking current: an untouched seeded ticket keeps its original age,
 * and history is topped up to "20 minutes ago" so dashboards always show today's trade.
 */
export async function refreshLiveSeed(venueId: string) {
  const db = await getDb();
  const now = Date.now();
  const stale = await db
    .select({ id: t.orders.id, createdAt: t.orders.createdAt, off: t.orders.seedOffsetMin })
    .from(t.orders)
    .where(
      and(
        eq(t.orders.venueId, venueId),
        eq(t.orders.isSeed, true),
        sql`(${t.orders.status} not in ('served','collected','cancelled') or ${t.orders.paymentStatus} = 'unpaid')`,
        sql`${t.orders.seedOffsetMin} is not null`,
        lt(t.orders.createdAt, new Date(now - 20 * 60000))
      )
    );
  for (const s of stale) {
    if (s.off == null) continue;
    // Keep each seeded ticket close to its intended age (within ~20 minutes).
    if (now - s.createdAt.getTime() < (s.off + 20) * 60000) continue;
    const shift = now - s.off * 60000 - s.createdAt.getTime();
    await db.execute(sql`update orders set created_at = created_at + (${String(Math.round(shift))}::bigint * interval '1 millisecond'),
      completed_at = case when completed_at is null then null else completed_at + (${String(Math.round(shift))}::bigint * interval '1 millisecond') end,
      ready_at = case when ready_at is null then null else ${new Date(now - 2 * 60000).toISOString()}::timestamptz end,
      pickup_at = case when pickup_at is null then null else ${new Date(now + 15 * 60000).toISOString()}::timestamptz end
      where id = ${s.id}`);
    await db.execute(sql`update order_items set started_at = case when started_at is null then null else started_at + (${String(Math.round(shift))}::bigint * interval '1 millisecond') end,
      ready_at = case when ready_at is null then null else ${new Date(now - 2 * 60000).toISOString()}::timestamptz end
      where order_id = ${s.id}`);
  }
  await topUpHistory(venueId);
}

const topUpRunning = new Set<string>();
export async function topUpHistory(venueId: string) {
  if (topUpRunning.has(venueId)) return;
  topUpRunning.add(venueId);
  try {
    const db = await getDb();
    const [venue] = await db.select().from(t.venues).where(eq(t.venues.id, venueId));
    if (!venue?.historyThrough) return;
    const to = new Date(Date.now() - 20 * 60000);
    if (to.getTime() - venue.historyThrough.getTime() < 10 * 60000) return;
    // Claim the window first so concurrent requests do not double-generate.
    const claimed = await db
      .update(t.venues)
      .set({ historyThrough: to })
      .where(and(eq(t.venues.id, venueId), eq(t.venues.historyThrough, venue.historyThrough)))
      .returning({ id: t.venues.id });
    if (!claimed.length) return;
    const from = new Date(Math.max(venue.historyThrough.getTime(), Date.now() - 35 * 86400000));
    const sv = SEED_VENUES.find((v) => v.slug === venue.slug);
    const items = await db.select().from(t.items).where(eq(t.items.venueId, venueId));
    const tablesRows = await db.select({ id: t.tables.id }).from(t.tables).where(eq(t.tables.venueId, venueId));
    const hours = await db.select().from(t.openingHours).where(eq(t.openingHours.venueId, venueId));
    if (!items.length || !tablesRows.length) return;
    const ctx: GenCtx = {
      venue,
      items: items.map((i) => ({ id: i.id, name: i.name, price: i.price, stationId: i.stationId, weight: 3, defaults: [] })),
      tableIds: tablesRows.map((x) => x.id),
      hours: new Map(hours.filter((h) => !h.closed).map((h) => [h.day, { open: toMinutes(h.open), close: toMinutes(h.close) }])),
      ordersPerDay: sv?.ordersPerDay ?? [30, 50],
    };
    const seq = { n: 0 };
    const gen = generateHistory(ctx, from, to, seq, 4242 + venue.slug.length);
    if (!gen.length) return;
    const [{ next }] = await db
      .update(t.venues)
      .set({ orderSeq: sql`${t.venues.orderSeq} + ${gen.length}` })
      .where(eq(t.venues.id, venueId))
      .returning({ next: t.venues.orderSeq });
    gen.forEach((g, i) => (g.order.code = `A-${next - gen.length + i + 1}`));
    await insertChunked(t.orders, gen.map((g) => g.order));
    await insertChunked(t.orderItems, gen.flatMap((g) => g.lines));
    // Prune very old history.
    const cutoff = new Date(Date.now() - 40 * 86400000);
    const old = await db.select({ id: t.orders.id }).from(t.orders).where(and(eq(t.orders.venueId, venueId), lt(t.orders.createdAt, cutoff)));
    if (old.length) {
      const ids = old.map((o) => o.id);
      await db.delete(t.orderItems).where(inArray(t.orderItems.orderId, ids));
      await db.delete(t.orders).where(inArray(t.orders.id, ids));
    }
  } finally {
    topUpRunning.delete(venueId);
  }
}
