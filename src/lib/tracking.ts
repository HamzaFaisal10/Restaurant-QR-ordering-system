import "server-only";
import { and, eq, inArray, ne } from "drizzle-orm";
import * as t from "@/db/schema";
import { db } from "./data";

export async function getTracking(orderId: string, token: string) {
  const d = await db();
  const [o] = await d.select().from(t.orders).where(eq(t.orders.id, orderId));
  if (!o || o.guestToken !== token) return null;
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, o.venueId));
  const lines = await d.select().from(t.orderItems).where(eq(t.orderItems.orderId, o.id));
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, o.venueId));
  const stationName = new Map(stations.map((s) => [s.id, s.name]));
  let table: { label: string; area: string; token: string } | null = null;
  let tableOrders: { id: string; code: string; total: number; paymentStatus: string; paymentMethod: string; refunded: number }[] = [];
  let assists: { id: string; type: string; status: string; createdAt: string }[] = [];
  if (o.tableId) {
    const [row] = await d
      .select({ table: t.tables, area: t.areas })
      .from(t.tables)
      .innerJoin(t.areas, eq(t.areas.id, t.tables.areaId))
      .where(eq(t.tables.id, o.tableId));
    if (row) table = { label: row.table.label, area: row.area.name, token: row.table.qrToken };
    // Orders at the same table in the last 4 hours (for the bill)
    const since = new Date(Date.now() - 4 * 3600000);
    const others = await d
      .select()
      .from(t.orders)
      .where(and(eq(t.orders.tableId, o.tableId), ne(t.orders.status, "cancelled")));
    tableOrders = others
      .filter((x) => x.createdAt >= since && (x.id === o.id || x.guestToken === o.guestToken || x.paymentStatus === "unpaid"))
      .filter((x) => !x.isSeed || x.id === o.id)
      .map((x) => ({ id: x.id, code: x.code, total: x.total, paymentStatus: x.paymentStatus, paymentMethod: x.paymentMethod, refunded: x.refundedAmount }));
    const as = await d
      .select()
      .from(t.assistRequests)
      .where(and(eq(t.assistRequests.tableId, o.tableId), inArray(t.assistRequests.status, ["open", "ack"])));
    assists = as.map((a) => ({ id: a.id, type: a.type, status: a.status, createdAt: a.createdAt.toISOString() }));
  }
  let loyalty: { stamps: number; target: number; reward: string } | null = null;
  if (o.phone && venue.loyaltyEnabled) {
    const [c] = await d
      .select()
      .from(t.loyaltyCards)
      .where(and(eq(t.loyaltyCards.venueId, venue.id), eq(t.loyaltyCards.phone, o.phone)));
    if (c) loyalty = { stamps: c.stamps % venue.loyaltyTarget, target: venue.loyaltyTarget, reward: venue.loyaltyReward };
  }

  const basePrep = venue.busyOn ? venue.busyEtaMin : o.type === "pickup" ? 18 : 14;
  const etaAt = o.type === "pickup" && o.pickupAt ? o.pickupAt : new Date(o.createdAt.getTime() + basePrep * 60000);

  const byStation = new Map<string, { name: string; status: string[] }>();
  for (const l of lines) {
    const key = l.stationId ?? "none";
    if (!byStation.has(key)) byStation.set(key, { name: stationName.get(key) ?? "Kitchen", status: [] });
    byStation.get(key)!.status.push(l.stationStatus);
  }

  return {
    serverTime: new Date().toISOString(),
    order: {
      id: o.id,
      code: o.code,
      type: o.type,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      readyAt: o.readyAt?.toISOString() ?? null,
      completedAt: o.completedAt?.toISOString() ?? null,
      pickupAt: o.pickupAt?.toISOString() ?? null,
      etaAt: etaAt.toISOString(),
      customerName: o.customerName,
      phone: o.phone,
      email: o.email,
      note: o.note,
      subtotal: o.subtotal,
      service: o.service,
      tax: o.tax,
      tip: o.tip,
      total: o.total,
      refunded: o.refundedAmount,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      cardBrand: o.cardBrand,
      cardLast4: o.cardLast4,
    },
    lines: lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, unitPrice: l.unitPrice, modifiers: l.modifiers, notes: l.notes, station: stationName.get(l.stationId ?? "") ?? "Kitchen", status: l.stationStatus })),
    stations: [...byStation.values()].map((s) => ({
      name: s.name,
      state: s.status.every((x) => x === "served") ? "served" : s.status.every((x) => x === "ready" || x === "served") ? "ready" : s.status.some((x) => x !== "new") ? "preparing" : "new",
    })),
    venue: {
      slug: venue.slug,
      name: venue.name,
      currency: venue.currency,
      locale: venue.locale,
      timezone: venue.timezone,
      address: venue.address,
      taxName: venue.taxName,
      pricesIncludeTax: venue.pricesIncludeTax,
      paymentMethods: venue.paymentMethods,
      region: venue.region,
      logoText: venue.logoText,
      serviceBp: venue.serviceBp,
    },
    table,
    tableOrders,
    assists,
    loyalty,
  };
}

export type Tracking = NonNullable<Awaited<ReturnType<typeof getTracking>>>;
