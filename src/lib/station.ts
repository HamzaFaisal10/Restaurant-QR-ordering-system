import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, ne, sql } from "drizzle-orm";
import * as t from "@/db/schema";
import { db } from "./data";
import { startOfLocalDay } from "./util";

const lastRefresh = new Map<string, number>();
export async function maybeRefreshSeed(venueId: string) {
  const now = Date.now();
  if (now - (lastRefresh.get(venueId) ?? 0) < 60_000) return;
  lastRefresh.set(venueId, now);
  const { refreshLiveSeed } = await import("@/db/seed");
  await refreshLiveSeed(venueId).catch((e) => console.error("refreshLiveSeed", e));
}

export type Ticket = {
  orderId: string;
  code: string;
  type: string;
  table: string | null;
  area: string | null;
  customerName: string | null;
  pickupAt: string | null;
  note: string | null;
  createdAt: string;
  state: "new" | "preparing" | "ready";
  paid: boolean;
  otherStations: string[];
  lines: { id: string; name: string; qty: number; modifiers: string[]; notes: string | null }[];
};

export async function getStationBoard(venueId: string, stationId: string) {
  const d = await db();
  await maybeRefreshSeed(venueId);
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, venueId));
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, venueId)).orderBy(asc(t.stations.sort));
  const station = stations.find((s) => s.id === stationId);
  if (!venue || !station) return null;
  await d.update(t.stations).set({ lastSeenAt: new Date() }).where(eq(t.stations.id, stationId));

  const lines = await d
    .select({ line: t.orderItems, order: t.orders })
    .from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .where(
      and(
        eq(t.orderItems.venueId, venueId),
        eq(t.orderItems.stationId, stationId),
        inArray(t.orderItems.stationStatus, ["new", "preparing", "ready"]),
        ne(t.orders.status, "cancelled")
      )
    );
  const orderIds = [...new Set(lines.map((l) => l.order.id))];
  const tableIds = [...new Set(lines.map((l) => l.order.tableId).filter(Boolean))] as string[];
  const tableRows = tableIds.length
    ? await d.select({ id: t.tables.id, label: t.tables.label, area: t.areas.name }).from(t.tables).innerJoin(t.areas, eq(t.areas.id, t.tables.areaId)).where(inArray(t.tables.id, tableIds))
    : [];
  const tableMap = new Map(tableRows.map((r) => [r.id, r]));
  const others = orderIds.length
    ? await d.select().from(t.orderItems).where(and(inArray(t.orderItems.orderId, orderIds), ne(t.orderItems.stationId, stationId)))
    : [];
  const stationName = new Map(stations.map((s) => [s.id, s.name]));

  const byOrder = new Map<string, Ticket>();
  for (const { line, order } of lines) {
    let tk = byOrder.get(order.id);
    if (!tk) {
      const tb = order.tableId ? tableMap.get(order.tableId) : null;
      tk = {
        orderId: order.id,
        code: order.code,
        type: order.type,
        table: tb?.label ?? null,
        area: tb?.area ?? null,
        customerName: order.customerName,
        pickupAt: order.pickupAt?.toISOString() ?? null,
        note: order.note,
        createdAt: order.createdAt.toISOString(),
        state: "new",
        paid: order.paymentStatus === "paid",
        otherStations: [...new Set(others.filter((o) => o.orderId === order.id).map((o) => `${stationName.get(o.stationId ?? "") ?? "Other"}: ${o.qty} × ${o.name}`))],
        lines: [],
      };
      byOrder.set(order.id, tk);
    }
    tk.lines.push({ id: line.id, name: line.name, qty: line.qty, modifiers: line.modifiers.map((m) => m.name), notes: line.notes });
  }
  // A ticket's state is the least advanced line at this station.
  const rank = { new: 0, preparing: 1, ready: 2 } as const;
  for (const tk of byOrder.values()) {
    const ls = lines.filter((l) => l.order.id === tk.orderId).map((l) => rank[l.line.stationStatus as keyof typeof rank]);
    tk.state = (["new", "preparing", "ready"] as const)[Math.min(...ls)];
  }
  const tickets = [...byOrder.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const allDayMap = new Map<string, number>();
  for (const { line } of lines) if (line.stationStatus !== "ready") allDayMap.set(line.name, (allDayMap.get(line.name) ?? 0) + line.qty);
  const allDay = [...allDayMap.entries()].map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty);

  // Recall: most recently bumped (served) ticket at this station in the last 30 minutes
  const [recall] = await d
    .select({ orderId: t.orderItems.orderId, code: t.orders.code, bumpedAt: t.orderItems.bumpedAt })
    .from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .where(and(eq(t.orderItems.stationId, stationId), eq(t.orderItems.stationStatus, "served"), isNotNull(t.orderItems.bumpedAt), gte(t.orderItems.bumpedAt, new Date(Date.now() - 30 * 60000)), eq(t.orders.isSeed, false)))
    .orderBy(desc(t.orderItems.bumpedAt))
    .limit(1);

  const since = startOfLocalDay(new Date(), venue.timezone);
  const [avg] = await d
    .select({ s: sql<number>`coalesce(avg(extract(epoch from (${t.orders.readyAt} - ${t.orders.createdAt}))), 0)::float` })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venueId), gte(t.orders.createdAt, since), isNotNull(t.orders.readyAt)));

  return {
    venue: { id: venue.id, name: venue.name, slug: venue.slug, timezone: venue.timezone, busyOn: venue.busyOn, busyEtaMin: venue.busyEtaMin, busyStationId: venue.busyStationId },
    station: { id: station.id, name: station.name, kind: station.kind, autoPrint: station.autoPrint, printerName: station.printerName },
    stations: stations.map((s) => ({ id: s.id, name: s.name, kind: s.kind })),
    tickets,
    allDay,
    recall: recall ? { orderId: recall.orderId, code: recall.code } : null,
    avgPrepSec: Math.round(Number(avg?.s ?? 0)),
    serverTime: new Date().toISOString(),
  };
}
export type Board = NonNullable<Awaited<ReturnType<typeof getStationBoard>>>;
