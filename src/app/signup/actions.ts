"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import * as t from "@/db/schema";
import { ADMIN_COOKIE, cookieOpts, sign } from "@/lib/auth";
import { db } from "@/lib/data";
import { shortToken, uid } from "@/lib/util";

export async function signup(_prev: { error?: string } | undefined, form: FormData) {
  const venueName = String(form.get("venue") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const region = String(form.get("region") ?? "intl") === "pk" ? "pk" : "intl";
  if (!venueName || !name) return { error: "Please add your venue and your name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Please enter a valid email." };
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  const d = await db();
  const [exists] = await d.select().from(t.accounts).where(eq(t.accounts.email, email));
  if (exists) return { error: "There's already an account with this email. Log in instead." };
  let slug = venueName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "venue";
  const [taken] = await d.select().from(t.venues).where(eq(t.venues.slug, slug));
  if (taken) slug = `${slug}-${shortToken(4).toLowerCase()}`;
  const venueId = uid("ven");
  const pk = region === "pk";
  await d.insert(t.venues).values({
    id: venueId,
    slug,
    name: venueName.slice(0, 60),
    tagline: pk ? "Cafe" : "Restaurant",
    city: pk ? "Karachi" : "",
    logoText: venueName.split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase(),
    coverColor: "#7A3B26",
    region,
    currency: pk ? "PKR" : "GBP",
    locale: pk ? "en-PK" : "en-GB",
    timezone: pk ? "Asia/Karachi" : "Europe/London",
    taxName: pk ? "Sales tax" : "VAT",
    taxBp: pk ? 1500 : 2000,
    pricesIncludeTax: !pk,
    tipsEnabled: !pk,
    paymentMethods: pk ? ["counter", "cash", "wallet", "card"] : ["card", "counter", "cash"],
    languages: pk ? ["en", "ur"] : ["en"],
    statusMessage: "We've paused online orders for a few minutes. Please ask a member of staff.",
    loyaltyMinOrder: pk ? 50000 : 1500,
  });
  const accountId = uid("acc");
  await d.insert(t.accounts).values({ id: accountId, name: name.slice(0, 60), email, passwordHash: await bcrypt.hash(password, 8) });
  await d.insert(t.venueMembers).values({ accountId, venueId, role: "owner" });
  await d.insert(t.openingHours).values([0, 1, 2, 3, 4, 5, 6].map((day) => ({ venueId, day, open: "00:00", close: "23:59" })));
  const kitchen = uid("stn");
  await d.insert(t.stations).values([
    { id: kitchen, venueId, name: "Kitchen", kind: "kitchen", sort: 0 },
    { id: uid("stn"), venueId, name: "Bar", kind: "bar", sort: 1 },
  ]);
  const areaId = uid("area");
  await d.insert(t.areas).values({ id: areaId, venueId, name: "Inside", closedMessage: "This area is closed right now. Please ask a member of staff." });
  await d.insert(t.tables).values(
    Array.from({ length: 6 }).map((_, i) => ({ id: uid("tbl"), venueId, areaId, label: String(i + 1), seats: 4, qrToken: shortToken(8), x: 24 + (i % 4) * 104, y: 48 + Math.floor(i / 4) * 100, sort: i }))
  );
  const catId = uid("cat");
  await d.insert(t.categories).values({ id: catId, venueId, name: "Mains", sort: 0 });
  await d.insert(t.items).values({ id: uid("itm"), venueId, categoryId: catId, name: "Your first dish", description: "Edit or delete me from the menu editor", price: pk ? 50000 : 1000, stationId: kitchen });
  await d.insert(t.staff).values({ id: uid("stf"), venueId, name: "Kitchen team", role: "kitchen", pinHash: await bcrypt.hash("1111", 6) });
  (await cookies()).set(ADMIN_COOKIE, await sign({ k: "admin", accountId, venueId, name }), cookieOpts);
  redirect("/admin/menu");
}
