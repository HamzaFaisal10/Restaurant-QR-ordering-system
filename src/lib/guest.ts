import "server-only";
import { eq } from "drizzle-orm";
import * as t from "@/db/schema";
import { db, getHours, getMenu, openState, scheduleActive, specialActive, specialSoldToday } from "./data";
import type { GuestContext, GuestPayload } from "./guest-types";
import { DAY_NAMES } from "./util";

function daysLabel(days: number[]) {
  const s = [...days].sort();
  if (s.length === 7) return "Every day";
  if (s.join() === "1,2,3,4,5") return "Mon–Fri";
  if (s.join() === "0,6") return "Weekends";
  return s.map((d) => DAY_NAMES[d]).join(", ");
}

export async function buildGuestPayload(venue: t.Venue, context: GuestContext): Promise<GuestPayload> {
  const menu = await getMenu(venue.id);
  const { hours, special } = await getHours(venue.id);
  const now = new Date();
  const os = openState(venue, hours, special, now);
  const sold = await specialSoldToday(venue);

  const activeSpecials = menu.specials.filter((s) => specialActive(s, venue, now));
  const specialByItem = new Map(activeSpecials.map((s) => [s.itemId, s]));
  const itemById = new Map(menu.items.map((i) => [i.id, i]));

  const categories = menu.categories
    .filter((c) => c.isAvailable && scheduleActive(c.schedule, venue, now))
    .map((c) => ({ id: c.id, name: c.name, nameUr: c.nameUr, scheduleLabel: c.schedule ? `${daysLabel(c.schedule.days)} ${c.schedule.start}–${c.schedule.end}` : null }));
  const catIds = new Set(categories.map((c) => c.id));

  const items = menu.items
    .filter((i) => catIds.has(i.categoryId))
    .map((i) => {
      const sp = specialByItem.get(i.id);
      const limitLeft = sp?.dailyLimit != null ? Math.max(0, sp.dailyLimit - (sold.get(i.id) ?? 0)) : null;
      const specialOn = !!sp && (limitLeft == null || limitLeft > 0);
      return {
        id: i.id,
        categoryId: i.categoryId,
        name: i.name,
        nameUr: i.nameUr,
        description: i.description,
        descriptionUr: i.descriptionUr,
        price: specialOn ? sp!.specialPrice : i.price,
        basePrice: i.price,
        photo: i.photo,
        photoColor: i.photoColor,
        tags: i.tags,
        allergens: i.allergens,
        available: i.isAvailable,
        specialId: specialOn ? sp!.id : null,
        groups: menu.groups
          .filter((g) => g.itemId === i.id)
          .map((g) => ({
            id: g.id,
            name: g.name,
            nameUr: g.nameUr,
            required: g.required,
            min: g.minSelect,
            max: g.maxSelect,
            options: menu.modifiers
              .filter((m) => m.groupId === g.id)
              .map((m) => ({ id: m.id, name: m.name, nameUr: m.nameUr, priceDelta: m.priceDelta, isDefault: m.isDefault, isAvailable: m.isAvailable })),
          })),
      };
    });

  const specials = activeSpecials
    .map((s) => {
      const it = itemById.get(s.itemId);
      if (!it || !it.isAvailable) return null;
      const left = s.dailyLimit != null ? Math.max(0, s.dailyLimit - (sold.get(s.itemId) ?? 0)) : null;
      if (left === 0) return null;
      return {
        id: s.id,
        itemId: s.itemId,
        title: s.title,
        description: s.description,
        price: s.specialPrice,
        originalPrice: it.price,
        popup: s.popup,
        untilLabel: s.endTime === "23:59" ? "until close" : `until ${s.endTime}`,
        whenLabel: `${daysLabel(s.days)} · ${s.startTime}–${s.endTime === "23:59" ? "close" : s.endTime}`,
        left,
        photo: it.photo,
        photoColor: it.photoColor,
      };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  const busyStation = venue.busyStationId ? menu.stations.find((s) => s.id === venue.busyStationId) : null;

  return {
    venue: {
      id: venue.id,
      slug: venue.slug,
      name: venue.name,
      tagline: venue.tagline,
      address: venue.address,
      wifi: venue.wifi,
      logoText: venue.logoText,
      coverColor: venue.coverColor,
      coverPhoto: venue.coverPhoto,
      region: venue.region,
      currency: venue.currency,
      locale: venue.locale,
      timezone: venue.timezone,
      taxName: venue.taxName,
      taxBp: venue.taxBp,
      pricesIncludeTax: venue.pricesIncludeTax,
      serviceBp: venue.serviceBp,
      serviceEnabled: venue.serviceEnabled,
      tipsEnabled: venue.tipsEnabled,
      tipOptions: venue.tipOptions,
      paymentMethods: venue.paymentMethods,
      languages: venue.languages,
      loyaltyEnabled: venue.loyaltyEnabled,
      loyaltyTarget: venue.loyaltyTarget,
      loyaltyReward: venue.loyaltyReward,
      loyaltyMinOrder: venue.loyaltyMinOrder,
      pickupEnabled: venue.pickupEnabled,
    },
    categories,
    items,
    specials,
    status: {
      ordering: venue.orderingStatus,
      message: venue.statusMessage,
      requiresAck: venue.statusRequiresAck,
      openLabel: os.label,
      openNow: os.open,
      busy: { on: venue.busyOn, etaMin: venue.busyEtaMin, stationName: busyStation?.name ?? null },
    },
    context,
    serverTime: now.toISOString(),
  };
}

export async function resolveTable(venueId: string, token: string) {
  const d = await db();
  const [row] = await d
    .select({ table: t.tables, area: t.areas })
    .from(t.tables)
    .innerJoin(t.areas, eq(t.areas.id, t.tables.areaId))
    .where(eq(t.tables.qrToken, token));
  if (!row || row.table.venueId !== venueId) return null;
  return row;
}
