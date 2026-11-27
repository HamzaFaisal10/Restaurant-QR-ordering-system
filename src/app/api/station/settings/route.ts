import { and, eq } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { fail, handle, ok } from "@/lib/http";

const schema = z.object({
  stationId: z.string(),
  autoPrint: z.boolean().optional(),
  busy: z.object({ on: z.boolean(), etaMin: z.number().int().min(5).max(120) }).optional(),
});
export async function POST(req: Request) {
  try {
    const s = await getStationSession();
    if (!s) return fail("Signed out", 401);
    const body = schema.parse(await req.json());
    const d = await db();
    if (body.autoPrint !== undefined)
      await d.update(t.stations).set({ autoPrint: body.autoPrint }).where(and(eq(t.stations.id, body.stationId), eq(t.stations.venueId, s.venueId)));
    if (body.busy)
      await d
        .update(t.venues)
        .set({ busyOn: body.busy.on, busyEtaMin: body.busy.etaMin, busyStationId: body.busy.on ? body.stationId : null, busySince: body.busy.on ? new Date() : null })
        .where(eq(t.venues.id, s.venueId));
    return ok({ ok: true });
  } catch (e) {
    return handle(e);
  }
}
