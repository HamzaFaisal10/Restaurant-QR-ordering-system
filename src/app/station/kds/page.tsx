import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import * as t from "@/db/schema";
import { KDS } from "@/components/station/KDS";
import { getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { getStationBoard } from "@/lib/station";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kitchen display" };

export default async function KdsPage() {
  const s = await getStationSession();
  if (!s) redirect("/station");
  let stationId = s.stationId;
  if (stationId === "floor") {
    const d = await db();
    const [first] = await d.select().from(t.stations).where(eq(t.stations.venueId, s.venueId)).orderBy(asc(t.stations.sort)).limit(1);
    stationId = first.id;
  }
  const board = await getStationBoard(s.venueId, stationId);
  if (!board) redirect("/station");
  return <KDS initial={board} staffName={s.staffName} />;
}
