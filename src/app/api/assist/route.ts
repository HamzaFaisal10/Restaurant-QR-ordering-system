import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { db } from "@/lib/data";
import { resolveTable } from "@/lib/guest";
import { fail, handle, ok } from "@/lib/http";
import { uid } from "@/lib/util";

const schema = z.object({
  venueSlug: z.string(),
  tableToken: z.string(),
  type: z.enum(["waiter", "bill"]),
  reason: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const d = await db();
    const [venue] = await d.select().from(t.venues).where(eq(t.venues.slug, body.venueSlug));
    if (!venue) return fail("Venue not found", 404);
    const tb = await resolveTable(venue.id, body.tableToken);
    if (!tb) return fail("Table not found", 404);
    const [existing] = await d
      .select()
      .from(t.assistRequests)
      .where(and(eq(t.assistRequests.tableId, tb.table.id), eq(t.assistRequests.type, body.type), inArray(t.assistRequests.status, ["open", "ack"])));
    if (existing) {
      if (body.reason) await d.update(t.assistRequests).set({ reason: body.reason }).where(eq(t.assistRequests.id, existing.id));
      return ok({ id: existing.id });
    }
    const id = uid("as");
    await d.insert(t.assistRequests).values({ id, venueId: venue.id, tableId: tb.table.id, type: body.type, reason: body.reason ?? null });
    return ok({ id }, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
