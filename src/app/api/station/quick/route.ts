import { and, asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import * as t from "@/db/schema";
import { db } from "@/lib/data";
import { STATION_COOKIE, cookieOpts, sign } from "@/lib/auth";

/** Quick sign-in for the sample venues: opens the kitchen (or floor) screen without a PIN. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = u.searchParams.get("venue") ?? "saffron-ember";
  const to = u.searchParams.get("to") === "floor" ? "floor" : "kds";
  const d = await db();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.slug, slug));
  if (!venue) return NextResponse.redirect(new URL("/station", req.url));
  const [station] = await d.select().from(t.stations).where(eq(t.stations.venueId, venue.id)).orderBy(asc(t.stations.sort)).limit(1);
  const [staff] = await d
    .select()
    .from(t.staff)
    .where(and(eq(t.staff.venueId, venue.id), eq(t.staff.role, to === "floor" ? "floor" : "kitchen")))
    .limit(1);
  if (!station || !staff) return NextResponse.redirect(new URL("/station", req.url));
  const token = await sign({ k: "station", venueId: venue.id, stationId: to === "floor" ? "floor" : station.id, staffId: staff.id, staffName: staff.name });
  (await cookies()).set(STATION_COOKIE, token, cookieOpts);
  return NextResponse.redirect(new URL(to === "floor" ? "/station/floor" : "/station/kds", req.url));
}
