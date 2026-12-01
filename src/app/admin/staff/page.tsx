import { eq } from "drizzle-orm";
import * as t from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/data";
import { fmtDate, fmtTime } from "@/lib/util";
import { Staff } from "@/components/admin/Staff";

export const metadata = { title: "Staff & PINs" };

export default async function StaffPage() {
  const { venue, session } = await requireAdmin();
  const d = await db();
  const members = await d
    .select({ acc: t.accounts, role: t.venueMembers.role })
    .from(t.venueMembers)
    .innerJoin(t.accounts, eq(t.accounts.id, t.venueMembers.accountId))
    .where(eq(t.venueMembers.venueId, venue.id));
  const staff = await d.select().from(t.staff).where(eq(t.staff.venueId, venue.id));
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, venue.id));
  const stName = new Map(stations.map((s) => [s.id, s.name]));
  const last = (dt: Date | null, st: string | null) => {
    if (!dt) return "Not yet";
    const mins = (Date.now() - dt.getTime()) / 60000;
    const where = st ? (st === "floor" ? "Floor" : stName.get(st) ?? "") : "";
    const when = mins < 10 ? "now" : mins < 60 * 18 ? `today ${fmtTime(dt, venue.timezone)}` : fmtDate(dt, venue.timezone);
    return where ? `${where} · ${when}` : when;
  };
  return (
    <div className="mx-auto max-w-[1240px]">
      <Staff
        people={[
          ...members
            .sort((a) => (a.role === "owner" ? -1 : 1))
            .map((m) => ({ id: m.acc.id, name: m.acc.name, role: m.role, signIn: m.acc.email, last: m.acc.id === session.accountId ? "Now" : "This week", kind: "account" as const })),
          ...staff.map((s) => ({ id: s.id, name: s.name, role: s.role, signIn: "PIN ••••", last: last(s.lastActiveAt, s.lastStation), kind: "pin" as const })),
        ]}
      />
    </div>
  );
}
