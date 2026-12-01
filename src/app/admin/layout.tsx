import { and, eq, inArray } from "drizzle-orm";
import * as t from "@/db/schema";
import { Sidebar } from "@/components/admin/Sidebar";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · TableTap admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, venue } = await requireAdmin();
  const d = await db();
  const open = await d
    .select({ id: t.orders.id })
    .from(t.orders)
    .where(and(eq(t.orders.venueId, venue.id), inArray(t.orders.status, ["placed", "accepted", "preparing", "ready"])));
  return (
    <div className="flex min-h-dvh flex-col bg-stone lg:flex-row">
      <Sidebar
        venue={{ name: venue.name, city: venue.city, currency: venue.currency, logoText: venue.logoText, coverColor: venue.coverColor, slug: venue.slug }}
        user={session.name}
        openOrders={open.length}
      />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-7">{children}</main>
    </div>
  );
}
