import "server-only";
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import * as t from "@/db/schema";
import { startOfLocalDay, toMinutes, zonedParts } from "./util";

let ready: Promise<void> | null = null;

/** First request on an empty database builds the schema and seed data. */
export function ensureDb() {
  if (!ready) {
    ready = (async () => {
      const db = await getDb();
      try {
        await db.execute(sql`select 1 from venues limit 1`);
      } catch {
        // Only one instance seeds; others wait for it to finish.
        let owner = false;
        try {
          await db.execute(sql`create table _init_lock (id int)`);
          owner = true;
        } catch {}
        if (owner) {
          try {
            const { resetDatabase } = await import("@/db/seed");
            await resetDatabase();
          } finally {
            await db.execute(sql`drop table if exists _init_lock`);
          }
        } else {
          for (let i = 0; i < 90; i++) {
            await new Promise((r) => setTimeout(r, 1000));
            try {
              const r = await db.execute(sql`select 1 from _init_lock limit 1`).then(() => true, () => false);
              if (!r) break;
            } catch {
              break;
            }
          }
        }
      }
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

export async function db() {
  await ensureDb();
  return getDb();
}

export async function getVenueBySlug(slug: string) {
  const d = await db();
  const [v] = await d.select().from(t.venues).where(eq(t.venues.slug, slug));
  return v ?? null;
}

export async function getVenue(id: string) {
  const d = await db();
  const [v] = await d.select().from(t.venues).where(eq(t.venues.id, id));
  return v ?? null;
}

export async function listVenues() {
  const d = await db();
  return d.select().from(t.venues).orderBy(asc(t.venues.createdAt));
}

export type OpenState = { open: boolean; label: string; reason?: "hours" | "special" };

export function openState(
  venue: t.Venue,
  hours: (typeof t.openingHours.$inferSelect)[],
  special: (typeof t.specialDays.$inferSelect)[],
  now = new Date()
): OpenState {
  const p = zonedParts(now, venue.timezone);
  const sd = special.find((s) => s.date === p.date && s.closed);
  if (sd) return { open: false, label: `Closed today · ${sd.label}`, reason: "special" };
  const h = hours.find((x) => x.day === p.weekday);
  if (!h || h.closed) return { open: false, label: "Closed today", reason: "hours" };
  const o = toMinutes(h.open);
  const c = toMinutes(h.close);
  if (p.minutes < o) return { open: false, label: `Opens at ${h.open}`, reason: "hours" };
  if (p.minutes > c) return { open: false, label: "Closed for today", reason: "hours" };
  if (h.open === "00:00" && h.close === "23:59") return { open: true, label: "Open 24 hours" };
  return { open: true, label: `Open until ${h.close === "23:59" ? "midnight" : h.close}` };
}

export function scheduleActive(schedule: t.CategorySchedule, venue: t.Venue, now = new Date()) {
  if (!schedule) return true;
  const p = zonedParts(now, venue.timezone);
  return schedule.days.includes(p.weekday) && p.minutes >= toMinutes(schedule.start) && p.minutes <= toMinutes(schedule.end);
}

export function specialActive(s: t.Special, venue: t.Venue, now = new Date()) {
  if (!s.isActive) return false;
  const p = zonedParts(now, venue.timezone);
  return s.days.includes(p.weekday) && p.minutes >= toMinutes(s.startTime) && p.minutes <= toMinutes(s.endTime);
}

export async function getMenu(venueId: string) {
  const d = await db();
  const [cats, its, stations] = await Promise.all([
    d.select().from(t.categories).where(eq(t.categories.venueId, venueId)).orderBy(asc(t.categories.sort)),
    d.select().from(t.items).where(eq(t.items.venueId, venueId)).orderBy(asc(t.items.sort)),
    d.select().from(t.stations).where(eq(t.stations.venueId, venueId)).orderBy(asc(t.stations.sort)),
  ]);
  const itemIds = its.map((i) => i.id);
  const groups = itemIds.length
    ? await d.select().from(t.modifierGroups).where(inArray(t.modifierGroups.itemId, itemIds)).orderBy(asc(t.modifierGroups.sort))
    : [];
  const groupIds = groups.map((g) => g.id);
  const mods = groupIds.length
    ? await d.select().from(t.modifiers).where(inArray(t.modifiers.groupId, groupIds)).orderBy(asc(t.modifiers.sort))
    : [];
  const specials = await d.select().from(t.specials).where(eq(t.specials.venueId, venueId)).orderBy(asc(t.specials.sort));
  return { categories: cats, items: its, groups, modifiers: mods, specials, stations };
}

export async function getHours(venueId: string) {
  const d = await db();
  const [hours, special] = await Promise.all([
    d.select().from(t.openingHours).where(eq(t.openingHours.venueId, venueId)),
    d.select().from(t.specialDays).where(eq(t.specialDays.venueId, venueId)),
  ]);
  return { hours, special };
}

/** Units of each special sold today (for daily limits). */
export async function specialSoldToday(venue: t.Venue) {
  const d = await db();
  const since = startOfLocalDay(new Date(), venue.timezone);
  const rows = await d
    .select({ itemId: t.orderItems.itemId, qty: sql<number>`sum(${t.orderItems.qty})::int` })
    .from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, since), sql`${t.orders.status} <> 'cancelled'`))
    .groupBy(t.orderItems.itemId);
  return new Map(rows.map((r) => [r.itemId, Number(r.qty)]));
}
