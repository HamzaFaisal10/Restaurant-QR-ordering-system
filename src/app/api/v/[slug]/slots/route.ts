import { getHours, getVenueBySlug } from "@/lib/data";
import { fail, ok } from "@/lib/http";
import { SLOT_MIN, slotCounts } from "@/lib/orders";
import { toMinutes, zonedParts, zonedTimeToUtc } from "@/lib/util";

export async function GET(_req: Request, ctx: RouteContext<"/api/v/[slug]/slots">) {
  const { slug } = await ctx.params;
  const venue = await getVenueBySlug(slug);
  if (!venue) return fail("Not found", 404);
  const { hours, special } = await getHours(venue.id);
  const now = new Date();
  const p = zonedParts(now, venue.timezone);
  const h = hours.find((x) => x.day === p.weekday && !x.closed);
  const closedToday = special.some((s) => s.date === p.date && s.closed);
  if (!h || closedToday) return ok({ slots: [], date: p.date });
  const closeMin = toMinutes(h.close) - 15;
  const startMin = Math.max(toMinutes(h.open) + 15, Math.ceil((p.minutes + 20) / SLOT_MIN) * SLOT_MIN);
  const slots: { at: string; label: string; left: number }[] = [];
  const from = zonedTimeToUtc(p.date, startMin, venue.timezone);
  const to = zonedTimeToUtc(p.date, closeMin + SLOT_MIN, venue.timezone);
  const counts = await slotCounts(venue.id, from, to);
  for (let m = startMin; m <= closeMin && slots.length < 24; m += SLOT_MIN) {
    const at = zonedTimeToUtc(p.date, m, venue.timezone);
    const k = Math.floor(at.getTime() / (SLOT_MIN * 60000));
    const used = counts.get(k) ?? 0;
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    slots.push({ at: at.toISOString(), label: `${hh}:${mm}`, left: Math.max(0, venue.slotCapacity - used) });
  }
  return ok({ slots, date: p.date, capacity: venue.slotCapacity });
}
