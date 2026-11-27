import { and, asc, eq, inArray } from "drizzle-orm";
import * as t from "@/db/schema";
import { StationLogin } from "@/components/station/StationLogin";
import { db, listVenues } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Station sign in" };

export default async function StationPage() {
  const venues = await listVenues();
  const d = await db();
  const stations = await d.select().from(t.stations).orderBy(asc(t.stations.sort));
  const open = await d
    .select({ stationId: t.orderItems.stationId, orderId: t.orderItems.orderId })
    .from(t.orderItems)
    .where(and(inArray(t.orderItems.stationStatus, ["new", "preparing", "ready"])));
  const counts = new Map<string, Set<string>>();
  for (const o of open) {
    if (!o.stationId) continue;
    if (!counts.has(o.stationId)) counts.set(o.stationId, new Set());
    counts.get(o.stationId)!.add(o.orderId);
  }
  return (
    <StationLogin
      venues={venues.map((v) => ({
        id: v.id,
        name: v.name,
        slug: v.slug,
        stations: stations.filter((s) => s.venueId === v.id).map((s) => ({ id: s.id, name: s.name, kind: s.kind, open: counts.get(s.id)?.size ?? 0 })),
      }))}
    />
  );
}
