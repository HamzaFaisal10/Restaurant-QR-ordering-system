"use server";
import bcrypt from "bcryptjs";
import { and, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as t from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { shortToken, uid } from "@/lib/util";

async function ctx() {
  const s = await getAdminSession();
  if (!s) throw new Error("Please log in again.");
  return { venueId: s.venueId, d: await db() };
}
const done = (path = "/admin") => {
  revalidatePath(path, "layout");
};

/* ---------------------------------- Orders --------------------------------- */

export async function refundOrder(orderId: string, amount: number, reason: string) {
  const { venueId, d } = await ctx();
  const [o] = await d.select().from(t.orders).where(and(eq(t.orders.id, orderId), eq(t.orders.venueId, venueId)));
  if (!o) return { error: "Order not found" };
  if (o.paymentStatus === "unpaid") return { error: "This order hasn't been paid yet. Cancel it instead." };
  const left = o.total - o.refundedAmount;
  if (amount <= 0 || amount > left) return { error: `You can refund up to ${(left / 100).toFixed(2)}.` };
  const refunded = o.refundedAmount + amount;
  await d.insert(t.refunds).values({ id: uid("ref"), orderId, venueId, amount, reason: reason.slice(0, 200) });
  await d
    .update(t.orders)
    .set({ refundedAmount: refunded, paymentStatus: refunded >= o.total ? "refunded" : "partially_refunded" })
    .where(eq(t.orders.id, orderId));
  done("/admin/orders");
}

export async function cancelOrder(orderId: string) {
  const { venueId, d } = await ctx();
  const [o] = await d.select().from(t.orders).where(and(eq(t.orders.id, orderId), eq(t.orders.venueId, venueId)));
  if (!o) return { error: "Order not found" };
  await d.update(t.orders).set({ status: "cancelled", completedAt: new Date() }).where(eq(t.orders.id, orderId));
  await d.update(t.orderItems).set({ stationStatus: "served", bumpedAt: new Date() }).where(eq(t.orderItems.orderId, orderId));
  if (o.paymentStatus === "paid") {
    await d.insert(t.refunds).values({ id: uid("ref"), orderId, venueId, amount: o.total - o.refundedAmount, reason: "Order cancelled" });
    await d.update(t.orders).set({ refundedAmount: o.total, paymentStatus: "refunded" }).where(eq(t.orders.id, orderId));
  }
  done("/admin/orders");
}

export async function markPaid(orderId: string) {
  const { venueId, d } = await ctx();
  await d.update(t.orders).set({ paymentStatus: "paid" }).where(and(eq(t.orders.id, orderId), eq(t.orders.venueId, venueId)));
  done("/admin/orders");
}

/* ----------------------------------- Menu ---------------------------------- */

export async function toggleCategory(id: string, on: boolean) {
  const { venueId, d } = await ctx();
  await d.update(t.categories).set({ isAvailable: on }).where(and(eq(t.categories.id, id), eq(t.categories.venueId, venueId)));
  done("/admin/menu");
}

export async function addCategory(name: string) {
  const { venueId, d } = await ctx();
  if (!name.trim()) return { error: "Give the category a name" };
  const [m] = await d.select({ m: max(t.categories.sort) }).from(t.categories).where(eq(t.categories.venueId, venueId));
  const id = uid("cat");
  await d.insert(t.categories).values({ id, venueId, name: name.trim().slice(0, 60), sort: (m?.m ?? 0) + 1 });
  done("/admin/menu");
  return { id };
}

export async function renameCategory(id: string, name: string, nameUr: string | null, schedule: t.CategorySchedule) {
  const { venueId, d } = await ctx();
  if (!name.trim()) return { error: "Name can't be empty" };
  await d
    .update(t.categories)
    .set({ name: name.trim().slice(0, 60), nameUr: nameUr?.trim() || null, schedule })
    .where(and(eq(t.categories.id, id), eq(t.categories.venueId, venueId)));
  done("/admin/menu");
}

export async function deleteCategory(id: string) {
  const { venueId, d } = await ctx();
  const items = await d.select({ id: t.items.id }).from(t.items).where(eq(t.items.categoryId, id));
  if (items.length) return { error: "Move or delete the items in this category first." };
  await d.delete(t.categories).where(and(eq(t.categories.id, id), eq(t.categories.venueId, venueId)));
  done("/admin/menu");
}

export async function reorder(kind: "categories" | "items", ids: string[]) {
  const { venueId, d } = await ctx();
  const table = kind === "categories" ? t.categories : t.items;
  for (const [i, id] of ids.entries()) await d.update(table).set({ sort: i }).where(and(eq(table.id, id), eq(table.venueId, venueId)));
  done("/admin/menu");
}

export async function toggleItem(id: string, on: boolean) {
  const { venueId, d } = await ctx();
  await d.update(t.items).set({ isAvailable: on }).where(and(eq(t.items.id, id), eq(t.items.venueId, venueId)));
  done("/admin/menu");
}

export async function setPrice(id: string, price: number) {
  const { venueId, d } = await ctx();
  if (!Number.isFinite(price) || price < 0 || price > 100000000) return { error: "Enter a valid price" };
  await d.update(t.items).set({ price: Math.round(price) }).where(and(eq(t.items.id, id), eq(t.items.venueId, venueId)));
  done("/admin/menu");
}

export type ItemInput = {
  id?: string;
  categoryId: string;
  name: string;
  nameUr: string | null;
  description: string;
  descriptionUr: string | null;
  price: number;
  photo: string | null;
  photoColor: string;
  tags: string[];
  allergens: string[];
  stationId: string | null;
  isAvailable: boolean;
  groups: {
    id?: string;
    name: string;
    nameUr: string | null;
    required: boolean;
    min: number;
    max: number;
    options: { id?: string; name: string; nameUr: string | null; priceDelta: number; isDefault: boolean; isAvailable: boolean }[];
  }[];
};

export async function saveItem(input: ItemInput) {
  const { venueId, d } = await ctx();
  if (!input.name.trim()) return { error: "The item needs a name." };
  if (!Number.isFinite(input.price) || input.price < 0) return { error: "Enter a valid price." };
  const [cat] = await d.select().from(t.categories).where(and(eq(t.categories.id, input.categoryId), eq(t.categories.venueId, venueId)));
  if (!cat) return { error: "Choose a category." };
  for (const g of input.groups) {
    if (!g.name.trim()) return { error: "Every option group needs a name." };
    if (!g.options.length) return { error: `Add at least one option to “${g.name}”.` };
    if (g.max < 1 || g.min < 0 || g.min > g.max) return { error: `Check the min/max for “${g.name}”.` };
    if (g.max > g.options.length) return { error: `“${g.name}” allows ${g.max} choices but only has ${g.options.length} options.` };
  }
  const id = input.id ?? uid("itm");
  const row = {
    venueId,
    categoryId: input.categoryId,
    name: input.name.trim().slice(0, 80),
    nameUr: input.nameUr?.trim() || null,
    description: input.description.trim().slice(0, 240),
    descriptionUr: input.descriptionUr?.trim() || null,
    price: Math.round(input.price),
    photo: input.photo?.trim() || null,
    photoColor: input.photoColor || "#B7834E",
    tags: input.tags.slice(0, 8),
    allergens: input.allergens.slice(0, 14),
    stationId: input.stationId,
    isAvailable: input.isAvailable,
  };
  if (input.id) {
    const [existing] = await d.select().from(t.items).where(and(eq(t.items.id, id), eq(t.items.venueId, venueId)));
    if (!existing) return { error: "Item not found" };
    await d.update(t.items).set(row).where(eq(t.items.id, id));
  } else {
    const [m] = await d.select({ m: max(t.items.sort) }).from(t.items).where(eq(t.items.categoryId, input.categoryId));
    await d.insert(t.items).values({ id, ...row, sort: (m?.m ?? 0) + 1 });
  }
  // Replace modifier groups
  const old = await d.select({ id: t.modifierGroups.id }).from(t.modifierGroups).where(eq(t.modifierGroups.itemId, id));
  if (old.length) {
    await d.delete(t.modifiers).where(inArray(t.modifiers.groupId, old.map((o) => o.id)));
    await d.delete(t.modifierGroups).where(eq(t.modifierGroups.itemId, id));
  }
  for (const [gi, g] of input.groups.entries()) {
    const gid = uid("mg");
    await d.insert(t.modifierGroups).values({
      id: gid,
      itemId: id,
      name: g.name.trim().slice(0, 60),
      nameUr: g.nameUr?.trim() || null,
      required: g.required,
      minSelect: g.required ? Math.max(1, g.min) : g.min,
      maxSelect: g.max,
      sort: gi,
    });
    await d.insert(t.modifiers).values(
      g.options.map((o, oi) => ({
        id: uid("mod"),
        groupId: gid,
        name: o.name.trim().slice(0, 60) || `Option ${oi + 1}`,
        nameUr: o.nameUr?.trim() || null,
        priceDelta: Math.round(o.priceDelta) || 0,
        isDefault: o.isDefault,
        isAvailable: o.isAvailable,
        sort: oi,
      }))
    );
  }
  done("/admin/menu");
  return { id };
}

export async function deleteItem(id: string) {
  const { venueId, d } = await ctx();
  const [it] = await d.select().from(t.items).where(and(eq(t.items.id, id), eq(t.items.venueId, venueId)));
  if (!it) return { error: "Item not found" };
  const gs = await d.select({ id: t.modifierGroups.id }).from(t.modifierGroups).where(eq(t.modifierGroups.itemId, id));
  if (gs.length) await d.delete(t.modifiers).where(inArray(t.modifiers.groupId, gs.map((g) => g.id)));
  await d.delete(t.modifierGroups).where(eq(t.modifierGroups.itemId, id));
  await d.delete(t.specials).where(eq(t.specials.itemId, id));
  await d.delete(t.items).where(eq(t.items.id, id));
  done("/admin/menu");
}

export type CsvRow = { name: string; category: string; price: number; description: string; tags: string[]; station: string; photo: string };

export async function importCsv(rows: CsvRow[], updateExisting: boolean) {
  const { venueId, d } = await ctx();
  const cats = await d.select().from(t.categories).where(eq(t.categories.venueId, venueId));
  const its = await d.select().from(t.items).where(eq(t.items.venueId, venueId));
  const sts = await d.select().from(t.stations).where(eq(t.stations.venueId, venueId));
  const catByName = new Map(cats.map((c) => [c.name.toLowerCase(), c]));
  const itemByName = new Map(its.map((i) => [i.name.toLowerCase(), i]));
  let created = 0,
    updated = 0,
    newCats = 0;
  let sort = cats.length;
  const palette = ["#B7834E", "#9C5B34", "#C08A4E", "#6E3A28", "#A8602F", "#C9A27A", "#7A3B26"];
  for (const r of rows.slice(0, 500)) {
    if (!r.name || !r.category || !Number.isFinite(r.price)) continue;
    let cat = catByName.get(r.category.toLowerCase());
    if (!cat) {
      const id = uid("cat");
      await d.insert(t.categories).values({ id, venueId, name: r.category.slice(0, 60), sort: sort++ });
      cat = { id, venueId, name: r.category, nameUr: null, sort, isAvailable: true, schedule: null };
      catByName.set(r.category.toLowerCase(), cat);
      newCats++;
    }
    const station = sts.find((s) => s.name.toLowerCase().startsWith(r.station.toLowerCase())) ?? sts[0];
    const existing = itemByName.get(r.name.toLowerCase());
    if (existing) {
      if (!updateExisting) continue;
      await d
        .update(t.items)
        .set({ price: r.price, description: r.description || existing.description, categoryId: cat.id, photo: r.photo || existing.photo, tags: r.tags.length ? r.tags : existing.tags, stationId: station?.id ?? existing.stationId })
        .where(eq(t.items.id, existing.id));
      updated++;
    } else {
      await d.insert(t.items).values({
        id: uid("itm"),
        venueId,
        categoryId: cat.id,
        name: r.name.slice(0, 80),
        description: r.description.slice(0, 240),
        price: r.price,
        photo: r.photo || null,
        photoColor: palette[created % palette.length],
        tags: r.tags,
        stationId: station?.id ?? null,
        sort: 100 + created,
      });
      created++;
    }
  }
  done("/admin/menu");
  return { created, updated, newCats };
}

/* --------------------------------- Specials -------------------------------- */

export type SpecialInput = {
  id?: string;
  itemId: string;
  title: string;
  description: string;
  specialPrice: number;
  days: number[];
  startTime: string;
  endTime: string;
  popup: boolean;
  dailyLimit: number | null;
  isActive: boolean;
};

export async function saveSpecial(input: SpecialInput) {
  const { venueId, d } = await ctx();
  const [it] = await d.select().from(t.items).where(and(eq(t.items.id, input.itemId), eq(t.items.venueId, venueId)));
  if (!it) return { error: "Choose a menu item" };
  if (!input.title.trim()) return { error: "Give the special a title" };
  if (!input.days.length) return { error: "Pick at least one day" };
  if (!/^\d\d:\d\d$/.test(input.startTime) || !/^\d\d:\d\d$/.test(input.endTime) || input.startTime >= input.endTime) return { error: "Check the start and end times" };
  const row = {
    venueId,
    itemId: input.itemId,
    title: input.title.trim().slice(0, 80),
    description: input.description.trim().slice(0, 240),
    specialPrice: Math.round(input.specialPrice),
    days: input.days,
    startTime: input.startTime,
    endTime: input.endTime,
    popup: input.popup,
    dailyLimit: input.dailyLimit,
    isActive: input.isActive,
  };
  if (input.id) await d.update(t.specials).set(row).where(and(eq(t.specials.id, input.id), eq(t.specials.venueId, venueId)));
  else await d.insert(t.specials).values({ id: uid("spc"), ...row });
  done("/admin/specials");
}

export async function deleteSpecial(id: string) {
  const { venueId, d } = await ctx();
  await d.delete(t.specials).where(and(eq(t.specials.id, id), eq(t.specials.venueId, venueId)));
  done("/admin/specials");
}

/* ------------------------------ Tables & areas ----------------------------- */

export async function setArea(id: string, patch: { isOpen?: boolean; closedMessage?: string; name?: string }) {
  const { venueId, d } = await ctx();
  await d.update(t.areas).set(patch).where(and(eq(t.areas.id, id), eq(t.areas.venueId, venueId)));
  done("/admin/tables");
}

export async function addArea(name: string) {
  const { venueId, d } = await ctx();
  if (!name.trim()) return { error: "Name the area" };
  const areas = await d.select().from(t.areas).where(eq(t.areas.venueId, venueId));
  await d.insert(t.areas).values({ id: uid("area"), venueId, name: name.trim().slice(0, 40), sort: areas.length, closedMessage: `${name.trim()} is closed right now. Please ask a member of staff.` });
  done("/admin/tables");
}

export async function addTable(areaId: string, label: string, seats: number) {
  const { venueId, d } = await ctx();
  const [area] = await d.select().from(t.areas).where(and(eq(t.areas.id, areaId), eq(t.areas.venueId, venueId)));
  if (!area) return { error: "Area not found" };
  if (!label.trim()) return { error: "Give the table a number or name" };
  const all = await d.select().from(t.tables).where(eq(t.tables.venueId, venueId));
  if (all.some((x) => x.label.toLowerCase() === label.trim().toLowerCase())) return { error: `There's already a table called ${label}` };
  const inArea = all.filter((x) => x.areaId === areaId);
  const i = inArea.length;
  await d.insert(t.tables).values({
    id: uid("tbl"),
    venueId,
    areaId,
    label: label.trim().slice(0, 12),
    seats: Math.max(1, Math.min(30, seats || 4)),
    qrToken: shortToken(8),
    x: 24 + (i % 4) * 104,
    y: 48 + Math.floor(i / 4) * 100,
    sort: i,
  });
  done("/admin/tables");
}

export async function deleteTable(id: string) {
  const { venueId, d } = await ctx();
  await d.delete(t.tables).where(and(eq(t.tables.id, id), eq(t.tables.venueId, venueId)));
  done("/admin/tables");
}

export async function regenerateCodes(areaId: string | null) {
  const { venueId, d } = await ctx();
  const rows = await d.select().from(t.tables).where(areaId ? and(eq(t.tables.venueId, venueId), eq(t.tables.areaId, areaId)) : eq(t.tables.venueId, venueId));
  for (const r of rows) await d.update(t.tables).set({ qrToken: shortToken(8) }).where(eq(t.tables.id, r.id));
  done("/admin/tables");
}

/* --------------------------------- Stations -------------------------------- */

export async function saveStation(input: { id?: string; name: string; kind: string; printerName: string; autoPrint: boolean }) {
  const { venueId, d } = await ctx();
  if (!input.name.trim()) return { error: "Name the station" };
  const row = { name: input.name.trim().slice(0, 40), kind: input.kind, printerName: input.printerName.slice(0, 40), autoPrint: input.autoPrint };
  if (input.id) await d.update(t.stations).set(row).where(and(eq(t.stations.id, input.id), eq(t.stations.venueId, venueId)));
  else {
    const all = await d.select().from(t.stations).where(eq(t.stations.venueId, venueId));
    await d.insert(t.stations).values({ id: uid("stn"), venueId, ...row, sort: all.length });
  }
  done("/admin/stations");
}

export async function routeItems(itemIds: string[], stationId: string) {
  const { venueId, d } = await ctx();
  const [st] = await d.select().from(t.stations).where(and(eq(t.stations.id, stationId), eq(t.stations.venueId, venueId)));
  if (!st) return { error: "Station not found" };
  await d.update(t.items).set({ stationId }).where(and(inArray(t.items.id, itemIds), eq(t.items.venueId, venueId)));
  done("/admin/stations");
}

/* ---------------------------- Hours & ordering ----------------------------- */

export async function setOrdering(status: t.OrderingStatus, message: string, requiresAck: boolean) {
  const { venueId, d } = await ctx();
  await d.update(t.venues).set({ orderingStatus: status, statusMessage: message.slice(0, 300), statusRequiresAck: requiresAck }).where(eq(t.venues.id, venueId));
  done();
}

export async function setBusy(on: boolean, etaMin: number, stationId: string | null) {
  const { venueId, d } = await ctx();
  await d
    .update(t.venues)
    .set({ busyOn: on, busyEtaMin: Math.max(5, Math.min(120, etaMin)), busyStationId: stationId, busySince: on ? new Date() : null })
    .where(eq(t.venues.id, venueId));
  done();
}

export async function saveHours(rows: { day: number; open: string; close: string; closed: boolean }[]) {
  const { venueId, d } = await ctx();
  for (const r of rows) {
    if (!r.closed && (!/^\d\d:\d\d$/.test(r.open) || !/^\d\d:\d\d$/.test(r.close) || r.open >= r.close)) return { error: "Opening time must be before closing time." };
  }
  await d.delete(t.openingHours).where(eq(t.openingHours.venueId, venueId));
  await d.insert(t.openingHours).values(rows.map((r) => ({ venueId, ...r })));
  done("/admin/hours");
}

export async function addSpecialDay(date: string, label: string) {
  const { venueId, d } = await ctx();
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return { error: "Pick a date" };
  await d.insert(t.specialDays).values({ id: uid("sd"), venueId, date, label: label.trim().slice(0, 60) || "Closed", closed: true });
  done("/admin/hours");
}

export async function deleteSpecialDay(id: string) {
  const { venueId, d } = await ctx();
  await d.delete(t.specialDays).where(and(eq(t.specialDays.id, id), eq(t.specialDays.venueId, venueId)));
  done("/admin/hours");
}

/* ----------------------------------- Staff --------------------------------- */

function newPin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function addStaff(name: string, role: string) {
  const { venueId, d } = await ctx();
  if (!name.trim()) return { error: "Add their name" };
  if (!["kitchen", "bar", "floor"].includes(role)) return { error: "Choose a role" };
  const pin = newPin();
  await d.insert(t.staff).values({ id: uid("stf"), venueId, name: name.trim().slice(0, 60), role, pinHash: await bcrypt.hash(pin, 6) });
  done("/admin/staff");
  return { pin };
}

export async function resetPin(staffId: string) {
  const { venueId, d } = await ctx();
  const pin = newPin();
  await d.update(t.staff).set({ pinHash: await bcrypt.hash(pin, 6) }).where(and(eq(t.staff.id, staffId), eq(t.staff.venueId, venueId)));
  done("/admin/staff");
  return { pin };
}

export async function removeStaff(staffId: string) {
  const { venueId, d } = await ctx();
  await d.delete(t.staff).where(and(eq(t.staff.id, staffId), eq(t.staff.venueId, venueId)));
  done("/admin/staff");
}

/* --------------------------------- Settings -------------------------------- */

export type SettingsInput = {
  name: string;
  tagline: string;
  wifi: string;
  phone: string;
  address: string;
  logoText: string;
  coverColor: string;
  coverPhoto: string | null;
  region: string;
  currency: string;
  timezone: string;
  taxName: string;
  taxBp: number;
  pricesIncludeTax: boolean;
  serviceBp: number;
  serviceEnabled: boolean;
  tipsEnabled: boolean;
  tipOptions: number[];
  paymentMethods: t.PaymentMethod[];
  languages: string[];
  pickupEnabled: boolean;
  slotCapacity: number;
  loyaltyEnabled: boolean;
  loyaltyTarget: number;
  loyaltyMinOrder: number;
  loyaltyReward: string;
};

export async function saveSettings(input: SettingsInput) {
  const { venueId, d } = await ctx();
  if (!input.name.trim()) return { error: "The venue needs a name." };
  if (!input.paymentMethods.length) return { error: "Turn on at least one payment method." };
  try {
    new Intl.DateTimeFormat("en", { timeZone: input.timezone });
  } catch {
    return { error: "Unknown time zone" };
  }
  await d
    .update(t.venues)
    .set({
      ...input,
      name: input.name.trim().slice(0, 60),
      logoText: input.logoText.trim().slice(0, 4) || input.name.trim().slice(0, 2).toUpperCase(),
      locale: input.currency === "PKR" ? "en-PK" : input.currency === "USD" ? "en-US" : input.currency === "AUD" ? "en-AU" : input.currency === "EUR" ? "en-IE" : "en-GB",
      taxBp: Math.max(0, Math.min(5000, Math.round(input.taxBp))),
      serviceBp: Math.max(0, Math.min(3000, Math.round(input.serviceBp))),
      slotCapacity: Math.max(1, Math.min(50, input.slotCapacity)),
      loyaltyTarget: Math.max(2, Math.min(20, input.loyaltyTarget)),
      tipOptions: input.tipOptions.filter((x) => x > 0 && x <= 50).slice(0, 4),
    })
    .where(eq(t.venues.id, venueId));
  done();
}
