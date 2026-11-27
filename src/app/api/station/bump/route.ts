import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { fail, handle, ok } from "@/lib/http";
import { syncOrderStatus } from "@/lib/orders";

const schema = z.object({ orderId: z.string(), stationId: z.string(), action: z.enum(["start", "ready", "served", "recall", "back"]) });

export async function POST(req: Request) {
  try {
    const s = await getStationSession();
    if (!s) return fail("Signed out", 401);
    const body = schema.parse(await req.json());
    const d = await db();
    const [order] = await d.select().from(t.orders).where(and(eq(t.orders.id, body.orderId), eq(t.orders.venueId, s.venueId)));
    if (!order) return fail("Order not found", 404);
    const now = new Date();
    const where = and(eq(t.orderItems.orderId, order.id), eq(t.orderItems.stationId, body.stationId));
    if (body.action === "start") await d.update(t.orderItems).set({ stationStatus: "preparing", startedAt: now }).where(and(where, eq(t.orderItems.stationStatus, "new")));
    if (body.action === "ready") await d.update(t.orderItems).set({ stationStatus: "ready", readyAt: now }).where(and(where, inArray(t.orderItems.stationStatus, ["new", "preparing"])));
    if (body.action === "served") await d.update(t.orderItems).set({ stationStatus: "served", bumpedAt: now }).where(where);
    if (body.action === "back") await d.update(t.orderItems).set({ stationStatus: "preparing", readyAt: null }).where(and(where, eq(t.orderItems.stationStatus, "ready")));
    if (body.action === "recall") {
      await d.update(t.orderItems).set({ stationStatus: "ready", bumpedAt: null }).where(where);
      await d.update(t.orders).set({ status: "ready", completedAt: null }).where(eq(t.orders.id, order.id));
    }
    const updated = await syncOrderStatus(order.id);
    return ok({ status: updated?.status });
  } catch (e) {
    return handle(e);
  }
}
