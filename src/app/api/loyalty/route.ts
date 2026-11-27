import { and, desc, eq } from "drizzle-orm";
import * as t from "@/db/schema";
import { db } from "@/lib/data";
import { fail, ok } from "@/lib/http";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = u.searchParams.get("venue") ?? "";
  const phone = (u.searchParams.get("phone") ?? "").trim();
  const d = await db();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.slug, slug));
  if (!venue) return fail("Not found", 404);
  if (phone.replace(/\D/g, "").length < 7) return fail("Enter your mobile number", 422);
  const [card] = await d.select().from(t.loyaltyCards).where(and(eq(t.loyaltyCards.venueId, venue.id), eq(t.loyaltyCards.phone, phone)));
  const history = await d
    .select({ code: t.orders.code, createdAt: t.orders.createdAt, type: t.orders.type, total: t.orders.total })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), eq(t.orders.phone, phone), eq(t.orders.stampAwarded, true)))
    .orderBy(desc(t.orders.createdAt))
    .limit(5);
  return ok({
    stamps: card ? card.stamps % venue.loyaltyTarget : 0,
    redeemed: card?.redeemed ?? 0,
    target: venue.loyaltyTarget,
    reward: venue.loyaltyReward,
    minOrder: venue.loyaltyMinOrder,
    history: history.map((h) => ({ ...h, createdAt: h.createdAt.toISOString() })),
  });
}
