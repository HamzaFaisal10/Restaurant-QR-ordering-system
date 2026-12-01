"use server";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import * as t from "@/db/schema";
import { ADMIN_COOKIE, cookieOpts, sign } from "@/lib/auth";
import { db } from "@/lib/data";

export async function login(_prev: { error?: string } | undefined, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const d = await db();
  const [acc] = await d.select().from(t.accounts).where(eq(t.accounts.email, email));
  if (!acc || !(await bcrypt.compare(password, acc.passwordHash))) return { error: "That email and password don't match." };
  const [m] = await d.select().from(t.venueMembers).where(eq(t.venueMembers.accountId, acc.id));
  if (!m) return { error: "This account isn't linked to a venue yet." };
  (await cookies()).set(ADMIN_COOKIE, await sign({ k: "admin", accountId: acc.id, venueId: m.venueId, name: acc.name }), cookieOpts);
  redirect("/admin");
}

/** Quick sign-in to a sample venue as its owner. */
export async function quickLogin(form: FormData) {
  const slug = String(form.get("venue") ?? "saffron-ember");
  const d = await db();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.slug, slug));
  if (!venue) redirect("/login");
  const [row] = await d
    .select({ acc: t.accounts })
    .from(t.venueMembers)
    .innerJoin(t.accounts, eq(t.accounts.id, t.venueMembers.accountId))
    .where(and(eq(t.venueMembers.venueId, venue.id), eq(t.venueMembers.role, "owner")));
  if (!row) redirect("/login");
  (await cookies()).set(ADMIN_COOKIE, await sign({ k: "admin", accountId: row.acc.id, venueId: venue.id, name: row.acc.name }), cookieOpts);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/login");
}
