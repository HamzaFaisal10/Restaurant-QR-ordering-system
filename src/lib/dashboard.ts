import "server-only";
import { and, eq, gte, inArray, isNotNull, lt, ne, sql } from "drizzle-orm";
import * as t from "@/db/schema";
import { db } from "./data";
import { maybeRefreshSeed } from "./station";
import { startOfLocalDay, zonedParts } from "./util";

export async function getDashboard(venue: t.Venue, range: "today" | "7d" | "30d") {
  const d = await db();
  await maybeRefreshSeed(venue.id);
  const now = new Date();
  const today = startOfLocalDay(now, venue.timezone);
  const days = range === "today" ? 1 : range === "7d" ? 7 : 30;
  const from = new Date(today.getTime() - (days - 1) * 86400000);
  const prevFrom = new Date(from.getTime() - 7 * 86400000);
  const prevTo = new Date(now.getTime() - 7 * 86400000);
  const notCancelled = ne(t.orders.status, "cancelled");

  const agg = async (a: Date, b: Date) => {
    const [r] = await d
      .select({
        n: sql<number>`count(*)::int`,
        sales: sql<number>`coalesce(sum(${t.orders.total} - ${t.orders.refundedAmount}),0)::bigint`,
        prep: sql<number>`coalesce(avg(extract(epoch from (${t.orders.readyAt} - ${t.orders.createdAt}))) filter (where ${t.orders.readyAt} is not null),0)::float`,
        card: sql<number>`count(*) filter (where ${t.orders.paymentMethod} = 'card')::int`,
        pickup: sql<number>`count(*) filter (where ${t.orders.type} = 'pickup')::int`,
      })
      .from(t.orders)
      .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, a), lt(t.orders.createdAt, b), notCancelled));
    return { n: Number(r.n), sales: Number(r.sales), prep: Number(r.prep), card: Number(r.card), pickup: Number(r.pickup) };
  };
  const cur = await agg(from, now);
  const prev = await agg(prevFrom, prevTo);

  // daily series, last 30 days
  const seriesFrom = new Date(today.getTime() - 29 * 86400000);
  const rows = await d
    .select({
      day: sql<string>`to_char(${t.orders.createdAt} at time zone ${venue.timezone}, 'YYYY-MM-DD')`,
      sales: sql<number>`sum(${t.orders.total} - ${t.orders.refundedAmount})::bigint`,
      n: sql<number>`count(*)::int`,
    })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, seriesFrom), notCancelled))
    .groupBy(sql`1`);
  const byDay = new Map(rows.map((r) => [r.day, { sales: Number(r.sales), n: Number(r.n) }]));
  const series = Array.from({ length: 30 }).map((_, i) => {
    const date = zonedParts(new Date(seriesFrom.getTime() + i * 86400000 + 3600000 * 12), venue.timezone).date;
    return { date, ...(byDay.get(date) ?? { sales: 0, n: 0 }) };
  });

  const top = await d
    .select({ name: t.orderItems.name, qty: sql<number>`sum(${t.orderItems.qty})::int`, rev: sql<number>`sum(${t.orderItems.qty} * ${t.orderItems.unitPrice})::bigint` })
    .from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, from), notCancelled))
    .groupBy(t.orderItems.name)
    .orderBy(sql`2 desc`)
    .limit(6);

  const live = await d
    .select({ status: t.orders.status, createdAt: t.orders.createdAt })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), inArray(t.orders.status, ["placed", "accepted", "preparing", "ready"])));
  const late = live.filter((o) => o.status !== "ready" && now.getTime() - o.createdAt.getTime() > 15 * 60000).length;

  const [stamps] = await d
    .select({ n: sql<number>`count(*)::int` })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, from), eq(t.orders.stampAwarded, true)));

  const hourly = await d
    .select({ h: sql<number>`extract(hour from ${t.orders.createdAt} at time zone ${venue.timezone})::int`, n: sql<number>`count(*)::int` })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, from), notCancelled, isNotNull(t.orders.createdAt)))
    .groupBy(sql`1`);

  return {
    range,
    cur,
    prev,
    series,
    top: top.map((x) => ({ name: x.name, qty: Number(x.qty), rev: Number(x.rev) })),
    live: {
      new: live.filter((o) => o.status === "placed" || o.status === "accepted").length,
      preparing: live.filter((o) => o.status === "preparing").length,
      ready: live.filter((o) => o.status === "ready").length,
      late,
    },
    stamps: Number(stamps?.n ?? 0),
    hourly: Array.from({ length: 24 }).map((_, h) => Number(hourly.find((x) => x.h === h)?.n ?? 0)),
  };
}
