import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { db, getHours, getMenu, openState, scheduleActive, specialActive, specialSoldToday } from "./data";
import { resolveTable } from "./guest";
import { computeTotals } from "./pricing";
import { shortToken, uid } from "./util";
import { SAMPLE_CARD } from "./card";

export const placeOrderSchema = z.object({
  venueSlug: z.string(),
  type: z.enum(["table", "pickup"]),
  tableToken: z.string().optional(),
  pickupSlot: z.string().optional(), // ISO or "asap"
  name: z.string().max(80).optional(),
  phone: z.string().max(30).optional(),
  email: z.string().max(120).optional(),
  note: z.string().max(300).optional(),
  tipPct: z.number().min(0).max(50).default(0),
  lines: z
    .array(
      z.object({
        itemId: z.string(),
        qty: z.number().int().min(1).max(20),
        modifierIds: z.array(z.string()).max(20),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1)
    .max(40),
  payment: z.object({
    method: z.enum(["card", "counter", "cash", "wallet"]),
    // The full card number never leaves the guest's browser; only brand + last four are sent.
    card: z.object({ last4: z.string().regex(/^\d{4}$/), brand: z.string().max(20) }).optional(),
  }),
});

export class OrderError extends Error {
  constructor(
    message: string,
    public field?: string
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export const SLOT_MIN = 15;

export async function slotCounts(venueId: string, from: Date, to: Date) {
  const d = await db();
  const rows = await d
    .select({ at: t.orders.pickupAt })
    .from(t.orders)
    .where(
      and(
        eq(t.orders.venueId, venueId),
        eq(t.orders.type, "pickup"),
        gte(t.orders.pickupAt, from),
        lt(t.orders.pickupAt, to),
        sql`${t.orders.status} <> 'cancelled'`
      )
    );
  const counts = new Map<number, number>();
  for (const r of rows) {
    if (!r.at) continue;
    const k = Math.floor(r.at.getTime() / (SLOT_MIN * 60000));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}

export async function placeOrder(input: z.infer<typeof placeOrderSchema>) {
  const d = await db();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.slug, input.venueSlug));
  if (!venue) throw new OrderError("This venue could not be found.");
  const now = new Date();
  const { hours, special } = await getHours(venue.id);
  const os = openState(venue, hours, special, now);
  if (venue.orderingStatus !== "open") throw new OrderError(venue.statusMessage || "Ordering is paused right now.");
  if (!os.open) throw new OrderError(`${venue.name} is closed right now. ${os.label}.`);

  let tableId: string | null = null;
  if (input.type === "table") {
    if (!input.tableToken) throw new OrderError("Please scan the QR code on your table.");
    const tb = await resolveTable(venue.id, input.tableToken);
    if (!tb) throw new OrderError("This table code is no longer valid. Please ask a member of staff.");
    if (!tb.area.isOpen) throw new OrderError(tb.area.closedMessage || `${tb.area.name} is closed right now.`);
    tableId = tb.table.id;
  } else if (!venue.pickupEnabled) {
    throw new OrderError("Pickup orders are not available right now.");
  }

  const menu = await getMenu(venue.id);
  const sold = await specialSoldToday(venue);
  const items = new Map(menu.items.map((i) => [i.id, i]));
  const cats = new Map(menu.categories.map((c) => [c.id, c]));
  const specials = new Map(menu.specials.filter((s) => specialActive(s, venue, now)).map((s) => [s.itemId, s]));

  const lines: (typeof t.orderItems.$inferInsert)[] = [];
  const orderId = uid("ord");
  for (const l of input.lines) {
    const it = items.get(l.itemId);
    const cat = it && cats.get(it.categoryId);
    if (!it || !cat || !cat.isAvailable || !scheduleActive(cat.schedule, venue, now))
      throw new OrderError(`${it?.name ?? "An item"} is no longer on the menu.`);
    if (!it.isAvailable) throw new OrderError(`Sorry, ${it.name} has just sold out.`);
    const groups = menu.groups.filter((g) => g.itemId === it.id);
    const chosen = new Set(l.modifierIds);
    const picked: { name: string; priceDelta: number }[] = [];
    for (const g of groups) {
      const opts = menu.modifiers.filter((m) => m.groupId === g.id);
      const sel = opts.filter((o) => chosen.has(o.id));
      sel.forEach((o) => chosen.delete(o.id));
      const min = g.required ? Math.max(1, g.minSelect) : g.minSelect;
      if (sel.length < min) throw new OrderError(`Please choose ${g.name.toLowerCase()} for ${it.name}.`);
      if (sel.length > g.maxSelect) throw new OrderError(`Too many options chosen for ${g.name.toLowerCase()}.`);
      for (const o of sel) {
        if (!o.isAvailable) throw new OrderError(`${o.name} is sold out.`);
        picked.push({ name: o.name, priceDelta: o.priceDelta });
      }
    }
    if (chosen.size) throw new OrderError("Your cart has options that changed. Please re-add the item.");
    const sp = specials.get(it.id);
    let base = it.price;
    if (sp) {
      const left = sp.dailyLimit != null ? sp.dailyLimit - (sold.get(it.id) ?? 0) : Infinity;
      if (left >= l.qty) base = sp.specialPrice;
      else if (left > 0) throw new OrderError(`Only ${left} left of today's ${sp.title}.`);
    }
    lines.push({
      id: uid("li"),
      orderId,
      venueId: venue.id,
      itemId: it.id,
      name: it.name,
      qty: l.qty,
      unitPrice: base + picked.reduce((s, m) => s + m.priceDelta, 0),
      modifiers: picked,
      notes: l.notes?.trim() || null,
      stationId: it.stationId,
    });
  }

  // Pickup slot
  let pickupAt: Date | null = null;
  if (input.type === "pickup") {
    if (!input.name?.trim()) throw new OrderError("Please add your name for the pickup order.", "name");
    if (!input.phone || input.phone.replace(/\D/g, "").length < 7) throw new OrderError("Please add a mobile number we can reach you on.", "phone");
    if (!input.pickupSlot || input.pickupSlot === "asap") {
      pickupAt = new Date(now.getTime() + 20 * 60000);
    } else {
      pickupAt = new Date(input.pickupSlot);
      if (isNaN(pickupAt.getTime()) || pickupAt.getTime() < now.getTime() + 10 * 60000)
        throw new OrderError("That pickup time has passed. Please choose another slot.");
      const slotStart = new Date(Math.floor(pickupAt.getTime() / (SLOT_MIN * 60000)) * SLOT_MIN * 60000);
      const counts = await slotCounts(venue.id, slotStart, new Date(slotStart.getTime() + SLOT_MIN * 60000));
      const used = [...counts.values()].reduce((a, b) => a + b, 0);
      if (used >= venue.slotCapacity) throw new OrderError("That pickup slot just filled up. Please choose another time.");
    }
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const tipPct = venue.tipsEnabled ? input.tipPct : 0;
  const totals = computeTotals(venue, subtotal, { type: input.type, tipPct });

  const method = input.payment.method;
  if (!venue.paymentMethods.includes(method)) throw new OrderError("That payment method isn't available here.");
  let cardLast4: string | null = null;
  let brand: string | null = null;
  if (method === "card") {
    const c = input.payment.card;
    if (!c) throw new OrderError("Please enter your card details.", "card");
    if (c.last4 !== SAMPLE_CARD.slice(-4))
      throw new OrderError("Your card was declined. No charge was made. Use 4242 4242 4242 4242 to complete checkout.", "number");
    cardLast4 = c.last4;
    brand = ["Visa", "Mastercard", "Amex"].includes(c.brand) ? c.brand : "Card";
  }

  const [seqRow] = await d
    .update(t.venues)
    .set(input.type === "pickup" ? { pickupSeq: sql`${t.venues.pickupSeq} % 99 + 1` } : { orderSeq: sql`${t.venues.orderSeq} + 1` })
    .where(eq(t.venues.id, venue.id))
    .returning({ orderSeq: t.venues.orderSeq, pickupSeq: t.venues.pickupSeq });
  const code = input.type === "pickup" ? `P-${seqRow.pickupSeq}` : `A-${seqRow.orderSeq}`;
  const guestToken = shortToken(16);
  const phone = input.phone?.trim() || null;

  let stampAwarded = false;
  if (phone && venue.loyaltyEnabled && totals.total >= venue.loyaltyMinOrder) stampAwarded = true;

  await d.insert(t.orders).values({
    id: orderId,
    venueId: venue.id,
    code,
    type: input.type,
    tableId,
    pickupAt,
    customerName: input.name?.trim() || null,
    phone,
    email: input.email?.trim() || null,
    note: input.note?.trim() || null,
    status: "placed",
    ...totals,
    paymentMethod: method,
    paymentStatus: method === "card" ? "paid" : "unpaid",
    cardBrand: brand,
    cardLast4,
    guestToken,
    stampAwarded,
  });
  await d.insert(t.orderItems).values(lines);

  if (stampAwarded && phone) {
    await d
      .insert(t.loyaltyCards)
      .values({ venueId: venue.id, phone, stamps: 1 })
      .onConflictDoUpdate({
        target: [t.loyaltyCards.venueId, t.loyaltyCards.phone],
        set: { stamps: sql`${t.loyaltyCards.stamps} + 1`, updatedAt: new Date() },
      });
  }
  return { id: orderId, guestToken, code };
}

/** Recompute the order's overall status from its station lines. */
export async function syncOrderStatus(orderId: string) {
  const d = await db();
  const [o] = await d.select().from(t.orders).where(eq(t.orders.id, orderId));
  if (!o || ["cancelled", "served", "collected"].includes(o.status)) return o;
  const lines = await d.select().from(t.orderItems).where(eq(t.orderItems.orderId, orderId));
  const st = lines.map((l) => l.stationStatus);
  let status = o.status;
  if (st.every((s) => s === "served")) status = o.type === "pickup" ? "collected" : "served";
  else if (st.every((s) => s === "ready" || s === "served")) status = "ready";
  else if (st.some((s) => s !== "new")) status = "preparing";
  else status = "placed";
  const patch: Partial<typeof t.orders.$inferInsert> = { status };
  if (status === "ready" && !o.readyAt) patch.readyAt = new Date();
  if ((status === "served" || status === "collected") && !o.completedAt) patch.completedAt = new Date();
  if (status !== o.status) await d.update(t.orders).set(patch).where(eq(t.orders.id, orderId));
  return { ...o, ...patch };
}
