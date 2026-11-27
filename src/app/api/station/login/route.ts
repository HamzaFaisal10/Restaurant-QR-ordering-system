import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import * as t from "@/db/schema";
import { db } from "@/lib/data";
import { STATION_COOKIE, cookieOpts, sign } from "@/lib/auth";
import { fail, handle, ok } from "@/lib/http";

const schema = z.object({ venueId: z.string(), stationId: z.string(), pin: z.string().regex(/^\d{4,6}$/) });

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const d = await db();
    const staff = await d.select().from(t.staff).where(eq(t.staff.venueId, body.venueId));
    let match: (typeof staff)[number] | null = null;
    for (const s of staff) if (s.pinHash && (await bcrypt.compare(body.pin, s.pinHash))) match = s;
    if (!match) return fail("That PIN didn't match. Try again.", 401);
    if (body.stationId !== "floor") {
      const [st] = await d.select().from(t.stations).where(and(eq(t.stations.id, body.stationId), eq(t.stations.venueId, body.venueId)));
      if (!st) return fail("Station not found", 404);
    }
    await d.update(t.staff).set({ lastActiveAt: new Date(), lastStation: body.stationId }).where(eq(t.staff.id, match.id));
    const token = await sign({ k: "station", venueId: body.venueId, stationId: body.stationId, staffId: match.id, staffName: match.name });
    (await cookies()).set(STATION_COOKIE, token, cookieOpts);
    return ok({ ok: true, name: match.name });
  } catch (e) {
    return handle(e);
  }
}
