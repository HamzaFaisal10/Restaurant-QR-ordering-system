import "server-only";
import { and, asc, eq, gte, inArray, ne } from "drizzle-orm";
import * as t from "@/db/schema";
import { db } from "./data";
import { maybeRefreshSeed } from "./station";

export async function getFloor(venueId: string) {
  const d = await db();
  await maybeRefreshSeed(venueId);
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, venueId));
  const areas = await d.select().from(t.areas).where(eq(t.areas.venueId, venueId)).orderBy(asc(t.areas.sort));
  const tables = await d.select().from(t.tables).where(eq(t.tables.venueId, venueId)).orderBy(asc(t.tables.sort));
  const since = new Date(Date.now() - 4 * 3600000);
  const orders = await d
    .select()
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venueId), eq(t.orders.type, "table"), gte(t.orders.createdAt, since), ne(t.orders.status, "cancelled")));
  const assists = await d
    .select()
    .from(t.assistRequests)
    .where(and(eq(t.assistRequests.venueId, venueId), inArray(t.assistRequests.status, ["open", "ack"])))
    .orderBy(asc(t.assistRequests.createdAt));
  const pickupUnpaid = await d
    .select()
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venueId), eq(t.orders.type, "pickup"), eq(t.orders.paymentStatus, "unpaid"), gte(t.orders.createdAt, since), ne(t.orders.status, "cancelled")));
  const now = Date.now();
  const tableInfo = tables.map((tb) => {
    const os = orders.filter((o) => o.tableId === tb.id);
    const open = os.filter((o) => !["served", "collected"].includes(o.status));
    const recentServed = os.filter((o) => o.status === "served" && o.completedAt && now - o.completedAt.getTime() < 75 * 60000);
    const unpaid = os.filter((o) => o.paymentStatus === "unpaid");
    const bill = assists.some((a) => a.tableId === tb.id && a.type === "bill");
    const oldestOpen = open.length ? Math.min(...open.map((o) => o.createdAt.getTime())) : null;
    let status: "empty" | "ordering" | "waiting" | "served" | "bill" = "empty";
    if (bill) status = "bill";
    else if (open.some((o) => o.status === "placed")) status = "ordering";
    else if (open.length) status = "waiting";
    else if (recentServed.length || unpaid.length) status = "served";
    return {
      id: tb.id,
      areaId: tb.areaId,
      label: tb.label,
      seats: tb.seats,
      x: tb.x,
      y: tb.y,
      w: tb.w,
      h: tb.h,
      shape: tb.shape,
      status,
      waitMin: oldestOpen ? Math.floor((now - oldestOpen) / 60000) : null,
      unpaidTotal: unpaid.reduce((s, o) => s + o.total, 0),
      unpaidIds: unpaid.map((o) => o.id),
      ready: open.filter((o) => o.status === "ready").map((o) => ({ id: o.id, code: o.code })),
    };
  });
  const tableLabel = new Map(tables.map((tb) => [tb.id, tb.label]));
  return {
    serverTime: new Date().toISOString(),
    venue: { id: venue.id, name: venue.name, currency: venue.currency, timezone: venue.timezone },
    areas: areas.map((a) => ({ id: a.id, name: a.name, isOpen: a.isOpen })),
    tables: tableInfo,
    assists: assists.map((a) => ({
      id: a.id,
      tableId: a.tableId,
      table: tableLabel.get(a.tableId) ?? "?",
      type: a.type,
      reason: a.reason,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      amount: a.type === "bill" ? tableInfo.find((x) => x.id === a.tableId)?.unpaidTotal ?? 0 : 0,
    })),
    pickupUnpaid: pickupUnpaid.map((o) => ({ id: o.id, code: o.code, name: o.customerName, total: o.total, status: o.status })),
    seated: tableInfo.filter((x) => x.status !== "empty").length,
  };
}
export type Floor = Awaited<ReturnType<typeof getFloor>>;
