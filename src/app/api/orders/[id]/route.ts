import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import * as t from "@/db/schema";
import { db } from "@/lib/data";
import { fail, handle, ok } from "@/lib/http";
import { getTracking } from "@/lib/tracking";
import { SAMPLE_CARD } from "@/lib/card";

export async function GET(req: Request, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  const k = new URL(req.url).searchParams.get("k") ?? "";
  const data = await getTracking(id, k);
  if (!data) return fail("Order not found", 404);
  return ok(data);
}

const paySchema = z.object({
  k: z.string(),
  action: z.literal("pay"),
  orderIds: z.array(z.string()).min(1).max(10),
  card: z.object({ last4: z.string(), brand: z.string() }),
});

/** Pay the remaining bill for a table by card. */
export async function POST(req: Request, ctx: RouteContext<"/api/orders/[id]">) {
  try {
    const { id } = await ctx.params;
    const body = paySchema.parse(await req.json());
    const d = await db();
    const [o] = await d.select().from(t.orders).where(eq(t.orders.id, id));
    if (!o || o.guestToken !== body.k) return fail("Order not found", 404);
    if (body.card.last4 !== SAMPLE_CARD.slice(-4))
      return fail("Your card was declined. No charge was made. Use 4242 4242 4242 4242 to complete checkout.", 409, { field: "number" });
    const targets = await d
      .select()
      .from(t.orders)
      .where(and(inArray(t.orders.id, body.orderIds), eq(t.orders.paymentStatus, "unpaid")));
    const allowed = targets.filter((x) => x.id === o.id || (o.tableId && x.tableId === o.tableId));
    for (const x of allowed) {
      await d
        .update(t.orders)
        .set({ paymentStatus: "paid", paymentMethod: "card", cardBrand: body.card.brand, cardLast4: body.card.last4 })
        .where(eq(t.orders.id, x.id));
    }
    if (o.tableId) {
      await d
        .update(t.assistRequests)
        .set({ status: "done" })
        .where(and(eq(t.assistRequests.tableId, o.tableId), eq(t.assistRequests.type, "bill")));
    }
    return ok({ paid: allowed.length });
  } catch (e) {
    return handle(e);
  }
}
