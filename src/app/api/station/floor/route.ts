import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { getFloor } from "@/lib/floor";
import { fail, handle, ok } from "@/lib/http";
import { syncOrderStatus } from "@/lib/orders";

export async function GET() {
  const s = await getStationSession();
  if (!s) return fail("Signed out", 401);
  return ok(await getFloor(s.venueId));
}

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ack"), assistId: z.string() }),
  z.object({ action: z.literal("done"), assistId: z.string() }),
  z.object({ action: z.literal("paid"), orderIds: z.array(z.string()).min(1), method: z.enum(["cash", "counter", "card"]).default("counter") }),
  z.object({ action: z.literal("served"), orderId: z.string() }),
]);

export async function POST(req: Request) {
  try {
    const s = await getStationSession();
    if (!s) return fail("Signed out", 401);
    const body = schema.parse(await req.json());
    const d = await db();
    if (body.action === "ack" || body.action === "done") {
      await d
        .update(t.assistRequests)
        .set({ status: body.action === "ack" ? "ack" : "done" })
        .where(and(eq(t.assistRequests.id, body.assistId), eq(t.assistRequests.venueId, s.venueId)));
    }
    if (body.action === "paid") {
      const rows = await d.select().from(t.orders).where(and(inArray(t.orders.id, body.orderIds), eq(t.orders.venueId, s.venueId)));
      for (const o of rows) await d.update(t.orders).set({ paymentStatus: "paid" }).where(eq(t.orders.id, o.id));
      const tableIds = [...new Set(rows.map((o) => o.tableId).filter(Boolean))] as string[];
      if (tableIds.length)
        await d.update(t.assistRequests).set({ status: "done" }).where(and(inArray(t.assistRequests.tableId, tableIds), eq(t.assistRequests.type, "bill")));
    }
    if (body.action === "served") {
      await d.update(t.orderItems).set({ stationStatus: "served", bumpedAt: new Date() }).where(eq(t.orderItems.orderId, body.orderId));
      await syncOrderStatus(body.orderId);
    }
    return ok({ ok: true });
  } catch (e) {
    return handle(e);
  }
}
